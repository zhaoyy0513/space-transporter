// src/components/MessageBubble.tsx
// 消息气泡组件 — 支持文本/图片/视频/文件四种类型
import { useState, useCallback } from 'react'
import {
  Copy,
  Check,
  Download,
  FileIcon,
  Image as ImageIcon,
  Film,
  Loader2,
} from 'lucide-react'
import type { ChatMessage } from '@/types/chat'
import { formatFileSize, formatTime } from '@/lib/utils'

interface MessageBubbleProps {
  message: ChatMessage
  onImageClick?: (blobUrl: string) => void
}

export function MessageBubble({ message, onImageClick }: MessageBubbleProps) {
  const isSelf = message.sender === 'self'

  return (
    <div
      className={`flex ${isSelf ? 'justify-end' : 'justify-start'} animate-fade-in`}
    >
      <div className={`max-w-[75%] sm:max-w-[65%] group`}>
        {/* 消息体 */}
        <div className={isSelf ? 'bubble-self' : 'bubble-peer'}>
          {message.type === 'text' && (
            <TextContent text={message.text ?? ''} isSelf={isSelf} />
          )}
          {message.type === 'image' && (
            <ImageContent message={message} onImageClick={onImageClick} />
          )}
          {message.type === 'video' && <VideoContent message={message} />}
          {message.type === 'file' && <FileContent message={message} />}

          {/* 传输进度条 */}
          {message.status === 'sending' &&
            message.progress !== undefined &&
            message.progress < 100 && (
              <div className="mt-2 mx-1">
                <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary-300 transition-all duration-300 ease-out"
                    style={{ width: `${message.progress}%` }}
                  />
                </div>
                <div className="text-[10px] text-white/50 mt-0.5 text-right">
                  {message.progress}%
                </div>
              </div>
            )}
        </div>

        {/* 时间戳 */}
        <div
          className={`text-[10px] text-text-muted mt-1 px-1 ${
            isSelf ? 'text-right' : 'text-left'
          }`}
        >
          {formatTime(message.timestamp)}
          {message.status === 'sending' && (
            <Loader2 className="w-3 h-3 inline-block ml-1 animate-spin" />
          )}
        </div>
      </div>
    </div>
  )
}

// ===== 子组件 =====

function TextContent({ text, isSelf }: { text: string; isSelf: boolean }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [text])

  return (
    <div className="relative px-4 py-2.5">
      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
        {text}
      </p>
      {/* 复制按钮 — hover 时浮出 */}
      <button
        onClick={handleCopy}
        className={`absolute -top-2 ${
          isSelf ? '-left-8' : '-right-8'
        } p-1 rounded-md bg-surface-600 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer hover:bg-surface-500`}
        title="复制文本"
        aria-label="复制消息文本"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-success" />
        ) : (
          <Copy className="w-3.5 h-3.5 text-text-muted" />
        )}
      </button>
    </div>
  )
}

function ImageContent({
  message,
  onImageClick,
}: {
  message: ChatMessage
  onImageClick?: (blobUrl: string) => void
}) {
  if (!message.blobUrl) {
    return (
      <div className="p-4 flex items-center gap-2 text-sm text-text-secondary">
        <ImageIcon className="w-5 h-5" />
        <span>接收图片中...</span>
      </div>
    )
  }

  return (
    <div className="p-1 cursor-pointer" onClick={() => onImageClick?.(message.blobUrl!)}>
      <img
        src={message.blobUrl}
        alt={message.fileName ?? '图片'}
        className="rounded-2xl max-h-64 w-auto object-cover"
        loading="lazy"
      />
    </div>
  )
}

function VideoContent({ message }: { message: ChatMessage }) {
  if (!message.blobUrl) {
    return (
      <div className="p-4 flex items-center gap-2 text-sm text-text-secondary">
        <Film className="w-5 h-5" />
        <span>接收视频中...</span>
      </div>
    )
  }

  return (
    <div className="p-1">
      <video
        src={message.blobUrl}
        controls
        preload="metadata"
        className="rounded-2xl max-h-64 w-auto"
      >
        <track kind="captions" />
      </video>
    </div>
  )
}

function FileContent({ message }: { message: ChatMessage }) {
  const handleDownload = useCallback(() => {
    if (!message.blobUrl) return
    const anchor = document.createElement('a')
    anchor.href = message.blobUrl
    anchor.download = message.fileName ?? 'download'
    anchor.click()
  }, [message.blobUrl, message.fileName])

  return (
    <div className="file-bubble m-1 px-4 py-3 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-primary-600/20 flex items-center justify-center shrink-0">
        <FileIcon className="w-5 h-5 text-primary-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate text-text-primary">
          {message.fileName ?? '未知文件'}
        </div>
        <div className="text-xs text-text-muted">
          {message.fileSize ? formatFileSize(message.fileSize) : '--'}
        </div>
      </div>
      {message.blobUrl && (
        <button
          onClick={handleDownload}
          className="p-2 rounded-lg bg-primary-600/20 hover:bg-primary-600/30 text-primary-400 transition-colors cursor-pointer shrink-0"
          title="下载文件"
          aria-label={`下载 ${message.fileName}`}
        >
          <Download className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}
