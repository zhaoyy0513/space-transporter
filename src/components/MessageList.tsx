// src/components/MessageList.tsx
// 消息列表 — 左右气泡布局 + 自动滚动
import { useState, useCallback } from 'react'
import { useChatStore } from '@/stores/useChatStore'
import { useAutoScroll } from '@/hooks/useAutoScroll'
import { MessageBubble } from './MessageBubble'
import { ImageLightbox } from './ImageLightbox'
import { MessageSquare } from 'lucide-react'

export function MessageList() {
  const messages = useChatStore((s) => s.messages)
  const containerRef = useAutoScroll(messages)

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)

  const handleImageClick = useCallback((blobUrl: string) => {
    setLightboxUrl(blobUrl)
  }, [])

  const handleCloseLightbox = useCallback(() => {
    setLightboxUrl(null)
  }, [])

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-text-muted animate-fade-in">
          <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">暂无消息</p>
          <p className="text-xs mt-1 opacity-60">
            发送文字或文件开始对话
          </p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3 no-scrollbar"
      >
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            onImageClick={handleImageClick}
          />
        ))}
      </div>

      {lightboxUrl && (
        <ImageLightbox
          imageUrl={lightboxUrl}
          onClose={handleCloseLightbox}
        />
      )}
    </>
  )
}
