// src/stores/useChatStore.ts
import { create } from 'zustand'
import type {
  ChatMessage,
  ConnectionStatus,
  DeviceInfo,
  MessageSender,
  MessageType,
  WsPayload,
  WsTextPayload,
  WsFileMetaPayload,
} from '@/types/chat'
import { generateMessageId, createBlobUrl, getFileCategory } from '@/lib/utils'

/** 文件分包大小 64KB — 局域网环境下的合理值 */
const FILE_CHUNK_SIZE = 64 * 1024

interface FileReceiveBuffer {
  meta: WsFileMetaPayload
  chunks: ArrayBuffer[]
  receivedCount: number
}

interface ChatStore {
  // ===== 连接状态 =====
  connectionStatus: ConnectionStatus
  wsInstance: WebSocket | null
  serverUrl: string
  peerDevice: DeviceInfo | null
  localDevice: DeviceInfo
  reconnectAttempt: number

  // ===== 消息列表 =====
  messages: ChatMessage[]

  // ===== 文件接收缓冲 =====
  fileBuffers: Map<string, FileReceiveBuffer>

  // ===== Actions =====
  setConnectionStatus: (status: ConnectionStatus) => void
  setServerUrl: (url: string) => void
  setPeerDevice: (device: DeviceInfo | null) => void
  connect: (url: string) => void
  disconnect: () => void
  sendTextMessage: (text: string) => void
  sendFile: (file: File) => void
  addMessage: (msg: ChatMessage) => void
  updateMessageProgress: (id: string, progress: number) => void
  updateMessageStatus: (id: string, status: ChatMessage['status']) => void
  updateMessageBlobUrl: (id: string, blobUrl: string) => void
  clearMessages: () => void
}

function detectPlatform(): DeviceInfo['platform'] {
  const ua = navigator.userAgent
  if (/Mobi|Android|iPhone|iPad/i.test(ua)) {
    return /iPad/i.test(ua) ? 'tablet' : 'mobile'
  }
  return 'desktop'
}

function getDeviceName(): string {
  const platform = detectPlatform()
  const names: Record<string, string> = {
    desktop: '💻 桌面端',
    mobile: '📱 手机端',
    tablet: '📱 平板端',
  }
  return names[platform] ?? '未知设备'
}

export const useChatStore = create<ChatStore>((set, get) => ({
  // ===== Initial State =====
  connectionStatus: 'disconnected',
  wsInstance: null,
  serverUrl: '',
  peerDevice: null,
  localDevice: {
    name: getDeviceName(),
    platform: detectPlatform(),
    userAgent: navigator.userAgent,
  },
  reconnectAttempt: 0,
  messages: [],
  fileBuffers: new Map(),

  // ===== Connection Management =====
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  setServerUrl: (url) => set({ serverUrl: url }),
  setPeerDevice: (device) => set({ peerDevice: device }),

  connect: (url: string) => {
    const { wsInstance } = get()
    // 防止重复连接
    if (wsInstance?.readyState === WebSocket.OPEN) return

    set({ connectionStatus: 'connecting', serverUrl: url })

    const ws = new WebSocket(url)
    ws.binaryType = 'arraybuffer'

    ws.onopen = () => {
      set({ connectionStatus: 'connected', wsInstance: ws, reconnectAttempt: 0 })
      // 握手：发送本机设备信息
      ws.send(JSON.stringify({
        type: 'handshake',
        device: get().localDevice,
      }))
    }

    ws.onmessage = (event: MessageEvent) => {
      if (event.data instanceof ArrayBuffer) {
        handleBinaryMessage(event.data, get, set)
        return
      }

      try {
        const payload = JSON.parse(event.data as string)
        handleJsonMessage(payload, get, set)
      } catch {
        // 非 JSON 消息忽略
      }
    }

    ws.onclose = () => {
      set({ connectionStatus: 'disconnected', wsInstance: null })
      // 指数退避重连
      const attempt = get().reconnectAttempt
      if (attempt < 5) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 16000)
        setTimeout(() => {
          set({ reconnectAttempt: attempt + 1 })
          get().connect(url)
        }, delay)
      }
    }

    ws.onerror = () => {
      // onclose 会紧接着触发，在那里处理重连
    }

    set({ wsInstance: ws })
  },

  disconnect: () => {
    const { wsInstance } = get()
    if (wsInstance) {
      wsInstance.close(1000, 'user-disconnect')
    }
    set({
      connectionStatus: 'disconnected',
      wsInstance: null,
      peerDevice: null,
      reconnectAttempt: 6, // 阻止自动重连
    })
  },

  // ===== 发送文本消息 =====
  sendTextMessage: (text: string) => {
    const { wsInstance } = get()
    if (!wsInstance || wsInstance.readyState !== WebSocket.OPEN) return

    const msgId = generateMessageId()
    const timestamp = Date.now()

    const payload: WsTextPayload = {
      type: 'text',
      id: msgId,
      text,
      timestamp,
    }

    wsInstance.send(JSON.stringify(payload))

    get().addMessage({
      id: msgId,
      sender: 'self',
      type: 'text',
      text,
      timestamp,
      status: 'sent',
    })
  },

  // ===== 发送文件（分包传输） =====
  sendFile: async (file: File) => {
    const { wsInstance } = get()
    if (!wsInstance || wsInstance.readyState !== WebSocket.OPEN) return

    const msgId = generateMessageId()
    const timestamp = Date.now()
    const totalChunks = Math.ceil(file.size / FILE_CHUNK_SIZE)
    const fileType = getFileCategory(file.type) as MessageType

    // 先发文件元数据
    const meta: WsFileMetaPayload = {
      type: 'file-meta',
      id: msgId,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      timestamp,
      totalChunks,
    }
    wsInstance.send(JSON.stringify(meta))

    // 本地先显示消息气泡（带进度）
    const localBlobUrl = URL.createObjectURL(file)
    get().addMessage({
      id: msgId,
      sender: 'self',
      type: fileType,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      blobUrl: localBlobUrl,
      timestamp,
      status: 'sending',
      progress: 0,
    })

    // 逐包发送二进制数据
    const buffer = await file.arrayBuffer()
    for (let i = 0; i < totalChunks; i++) {
      const start = i * FILE_CHUNK_SIZE
      const end = Math.min(start + FILE_CHUNK_SIZE, file.size)
      const chunk = buffer.slice(start, end)

      // 每个 chunk 前加 header: msgId(36B 定长) + chunkIndex(4B) + totalChunks(4B)
      const header = encodeChunkHeader(msgId, i, totalChunks)
      const payload = new Uint8Array(header.byteLength + chunk.byteLength)
      payload.set(new Uint8Array(header), 0)
      payload.set(new Uint8Array(chunk), header.byteLength)

      wsInstance.send(payload.buffer)

      const progress = Math.round(((i + 1) / totalChunks) * 100)
      get().updateMessageProgress(msgId, progress)

      // 适当让出主线程，避免阻塞 UI
      if (i % 10 === 0) {
        await new Promise((r) => setTimeout(r, 0))
      }
    }

    get().updateMessageStatus(msgId, 'sent')
  },

  // ===== Message CRUD =====
  addMessage: (msg) =>
    set((state) => ({ messages: [...state.messages, msg] })),

  updateMessageProgress: (id, progress) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, progress } : m
      ),
    })),

  updateMessageStatus: (id, status) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, status } : m
      ),
    })),

  updateMessageBlobUrl: (id, blobUrl) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, blobUrl } : m
      ),
    })),

  clearMessages: () => {
    // 释放内存中持有的 Blob 对象，防止大文件堆积导致内存泄漏
    get().messages.forEach((m) => {
      if (m.blobUrl) {
        URL.revokeObjectURL(m.blobUrl)
      }
    })
    set({ messages: [] })
  },
}))

// ===== 内部辅助函数 =====

/** 编码 chunk header: msgId(36B) + chunkIndex(4B uint32) + totalChunks(4B uint32) */
function encodeChunkHeader(
  msgId: string,
  chunkIndex: number,
  totalChunks: number
): ArrayBuffer {
  const encoder = new TextEncoder()
  const idBytes = encoder.encode(msgId.padEnd(36, '\0'))
  const buffer = new ArrayBuffer(36 + 8)
  const view = new DataView(buffer)

  new Uint8Array(buffer).set(idBytes.slice(0, 36), 0)
  view.setUint32(36, chunkIndex, true)
  view.setUint32(40, totalChunks, true)

  return buffer
}

/** 解码 chunk header */
function decodeChunkHeader(data: ArrayBuffer): {
  msgId: string
  chunkIndex: number
  totalChunks: number
  chunkData: ArrayBuffer
} {
  const decoder = new TextDecoder()
  const idBytes = new Uint8Array(data, 0, 36)
  const msgId = decoder.decode(idBytes).replace(/\0/g, '').trim()
  const view = new DataView(data)
  const chunkIndex = view.getUint32(36, true)
  const totalChunks = view.getUint32(40, true)
  const chunkData = data.slice(44)

  return { msgId, chunkIndex, totalChunks, chunkData }
}

/** 处理 JSON 消息 */
function handleJsonMessage(
  payload: WsPayload & { type: string; device?: DeviceInfo },
  get: () => ChatStore,
  set: (partial: Partial<ChatStore> | ((state: ChatStore) => Partial<ChatStore>)) => void
) {
  switch (payload.type) {
    case 'handshake':
      set({ peerDevice: payload.device ?? null })
      break

    case 'text': {
      const textPayload = payload as WsTextPayload
      get().addMessage({
        id: textPayload.id,
        sender: 'peer' as MessageSender,
        type: 'text',
        text: textPayload.text,
        timestamp: textPayload.timestamp,
        status: 'sent',
      })
      break
    }

    case 'file-meta': {
      const metaPayload = payload as WsFileMetaPayload
      const fileType = getFileCategory(metaPayload.mimeType) as MessageType

      // 初始化文件接收缓冲区
      const buffers = new Map(get().fileBuffers)
      buffers.set(metaPayload.id, {
        meta: metaPayload,
        chunks: new Array(metaPayload.totalChunks),
        receivedCount: 0,
      })
      set({ fileBuffers: buffers })

      // 添加消息气泡（带进度）
      get().addMessage({
        id: metaPayload.id,
        sender: 'peer' as MessageSender,
        type: fileType,
        fileName: metaPayload.fileName,
        fileSize: metaPayload.fileSize,
        mimeType: metaPayload.mimeType,
        timestamp: metaPayload.timestamp,
        status: 'sending',
        progress: 0,
      })
      break
    }
  }
}

/** 处理二进制消息（文件分包） */
function handleBinaryMessage(
  data: ArrayBuffer,
  get: () => ChatStore,
  set: (partial: Partial<ChatStore> | ((state: ChatStore) => Partial<ChatStore>)) => void
) {
  const { msgId, chunkIndex, totalChunks, chunkData } = decodeChunkHeader(data)
  const buffers = new Map(get().fileBuffers)
  const buffer = buffers.get(msgId)

  if (!buffer) return

  buffer.chunks[chunkIndex] = chunkData
  buffer.receivedCount++

  const progress = Math.round((buffer.receivedCount / totalChunks) * 100)
  get().updateMessageProgress(msgId, progress)

  // 所有分包到齐，组装完整文件
  if (buffer.receivedCount === totalChunks) {
    const completeData = mergeArrayBuffers(buffer.chunks)
    const blobUrl = createBlobUrl(completeData, buffer.meta.mimeType)

    get().updateMessageBlobUrl(msgId, blobUrl)
    get().updateMessageStatus(msgId, 'sent')

    buffers.delete(msgId)
    set({ fileBuffers: buffers })
  }
}

/** 合并多个 ArrayBuffer */
function mergeArrayBuffers(buffers: ArrayBuffer[]): ArrayBuffer {
  const totalLength = buffers.reduce((acc, b) => acc + b.byteLength, 0)
  const result = new Uint8Array(totalLength)
  let offset = 0
  for (const buf of buffers) {
    result.set(new Uint8Array(buf), offset)
    offset += buf.byteLength
  }
  return result.buffer
}
