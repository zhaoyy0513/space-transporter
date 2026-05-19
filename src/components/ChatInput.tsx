// src/components/ChatInput.tsx
// 底部输入区 — 文本输入、文件发送、粘贴图片
import {
  useState,
  useCallback,
  useRef,
  type KeyboardEvent,
  type ClipboardEvent,
  type ChangeEvent,
} from 'react'
import {
  Plus,
  Send,
  ImageIcon,
  Film,
  File as FileIcon,
  X,
} from 'lucide-react'
import { useChatStore } from '@/stores/useChatStore'

export function ChatInput() {
  const [text, setText] = useState('')
  const [showAttachMenu, setShowAttachMenu] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)

  const sendTextMessage = useChatStore((s) => s.sendTextMessage)
  const sendFile = useChatStore((s) => s.sendFile)
  const connectionStatus = useChatStore((s) => s.connectionStatus)

  const isConnected = connectionStatus === 'connected'

  // 自适应 textarea 高度
  const adjustHeight = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }, [])

  // 发送文本
  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || !isConnected) return
    sendTextMessage(trimmed)
    setText('')
    // 重置高度
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }, [text, isConnected, sendTextMessage])

  // Enter 发送，Shift+Enter 换行
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend]
  )

  // Ctrl+V 粘贴图片
  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLTextAreaElement>) => {
      const items = e.clipboardData?.items
      if (!items) return

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault()
          const file = item.getAsFile()
          if (file) sendFile(file)
          return
        }
      }
    },
    [sendFile]
  )

  // 文件选择处理
  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files
      if (!files) return
      for (const file of files) {
        sendFile(file)
      }
      // 重置 input，允许重复选择同一文件
      e.target.value = ''
      setShowAttachMenu(false)
    },
    [sendFile]
  )

  return (
    <div className="input-glass px-3 py-3 safe-bottom shrink-0">
      {/* 断线重连提示条 */}
      {!isConnected && (
        <div className="mb-2 px-3 py-1.5 rounded-lg bg-danger/10 text-danger text-xs text-center animate-fade-in">
          ⚠ 连接已断开，正在尝试重连...
        </div>
      )}

      <div className="flex items-end gap-2">
        {/* 附件按钮 */}
        <div className="relative">
          <button
            id="btn-attach"
            onClick={() => setShowAttachMenu(!showAttachMenu)}
            className="p-2.5 rounded-xl hover:bg-surface-500/50 text-text-muted hover:text-primary-400 transition-colors cursor-pointer"
            aria-label="发送附件"
          >
            {showAttachMenu ? (
              <X className="w-5 h-5" />
            ) : (
              <Plus className="w-5 h-5" />
            )}
          </button>

          {/* 附件弹出菜单 */}
          {showAttachMenu && (
            <div className="absolute bottom-full left-0 mb-2 glass rounded-xl p-1.5 min-w-[160px] animate-fade-in-scale shadow-xl z-20">
              <button
                onClick={() => imageInputRef.current?.click()}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-500/50 text-sm text-text-primary transition-colors cursor-pointer"
              >
                <ImageIcon className="w-4 h-4 text-success" />
                发送图片
              </button>
              <button
                onClick={() => videoInputRef.current?.click()}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-500/50 text-sm text-text-primary transition-colors cursor-pointer"
              >
                <Film className="w-4 h-4 text-info" />
                发送视频
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-500/50 text-sm text-text-primary transition-colors cursor-pointer"
              >
                <FileIcon className="w-4 h-4 text-warning" />
                发送文件
              </button>
            </div>
          )}

          {/* 隐藏的 file inputs */}
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
            multiple
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleFileChange}
          />
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileChange}
            multiple
          />
        </div>

        {/* 文本输入框 */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            adjustHeight()
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={isConnected ? '输入消息... (Ctrl+V 粘贴图片)' : '等待连接...'}
          disabled={!isConnected}
          rows={1}
          className="flex-1 resize-none bg-surface-700 border border-surface-500 rounded-xl px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all disabled:opacity-40 max-h-[120px] leading-relaxed"
        />

        {/* 发送按钮 */}
        <button
          id="btn-send"
          onClick={handleSend}
          disabled={!text.trim() || !isConnected}
          className="p-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shrink-0"
          aria-label="发送消息"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}
