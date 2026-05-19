// src/components/ImageLightbox.tsx
// 图片全屏查看器 — 点击图片气泡后弹出
import { useEffect, useCallback } from 'react'
import { X, Download } from 'lucide-react'

interface ImageLightboxProps {
  imageUrl: string
  onClose: () => void
}

export function ImageLightbox({ imageUrl, onClose }: ImageLightboxProps) {
  // Escape 键关闭
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    },
    [onClose]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    // 阻止背景滚动
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [handleKeyDown])

  const handleDownload = useCallback(() => {
    const anchor = document.createElement('a')
    anchor.href = imageUrl
    anchor.download = `image-${Date.now()}.png`
    anchor.click()
  }, [imageUrl])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="图片查看器"
    >
      {/* 背景遮罩 */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

      {/* 工具栏 */}
      <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleDownload()
          }}
          className="p-2.5 rounded-full glass hover:bg-white/10 text-white transition-colors cursor-pointer"
          title="下载图片"
          aria-label="下载图片"
        >
          <Download className="w-5 h-5" />
        </button>
        <button
          onClick={onClose}
          className="p-2.5 rounded-full glass hover:bg-white/10 text-white transition-colors cursor-pointer"
          title="关闭"
          aria-label="关闭图片查看器"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* 图片 */}
      <img
        src={imageUrl}
        alt="放大预览"
        className="relative z-10 max-w-[90vw] max-h-[85vh] object-contain rounded-lg shadow-2xl animate-fade-in-scale"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  )
}
