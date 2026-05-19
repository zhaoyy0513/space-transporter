// src/types/chat.ts

/** 消息的发送方标识 */
export type MessageSender = 'self' | 'peer'

/** 消息的内容类型 */
export type MessageType = 'text' | 'image' | 'video' | 'file'

/** 消息传输状态 */
export type MessageStatus = 'sending' | 'sent' | 'failed'

/** 连接状态 */
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected'

/** 聊天消息结构 */
export interface ChatMessage {
  id: string
  sender: MessageSender
  type: MessageType
  timestamp: number
  status: MessageStatus

  /** 文本内容 — type='text' 时必填 */
  text?: string

  /** 文件相关元数据 — type 为 image/video/file 时必填 */
  fileName?: string
  fileSize?: number
  mimeType?: string

  /** 文件的 Blob URL — 接收完成后生成 */
  blobUrl?: string

  /** 传输进度 0-100 */
  progress?: number
}

/**
 * WebSocket 传输协议消息格式
 * 文本消息走 JSON，文件走 binary 分包
 */
export interface WsTextPayload {
  type: 'text'
  id: string
  text: string
  timestamp: number
}

export interface WsFileMetaPayload {
  type: 'file-meta'
  id: string
  fileName: string
  fileSize: number
  mimeType: string
  timestamp: number
  /** 预计分包总数 */
  totalChunks: number
}

export interface WsFileChunkPayload {
  type: 'file-chunk'
  id: string
  chunkIndex: number
  totalChunks: number
}

export interface WsFileCompletePayload {
  type: 'file-complete'
  id: string
}

export interface WsHandshakePayload {
  type: 'handshake'
  device: DeviceInfo
}

export type WsPayload =
  | WsTextPayload
  | WsFileMetaPayload
  | WsFileChunkPayload
  | WsFileCompletePayload
  | WsHandshakePayload

/** 设备信息 — 连接握手时交换 */
export interface DeviceInfo {
  name: string
  platform: 'desktop' | 'mobile' | 'tablet'
  userAgent: string
}
