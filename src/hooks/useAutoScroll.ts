// src/hooks/useAutoScroll.ts
import { useEffect, useRef } from 'react'

/**
 * 消息列表自动滚动到底部
 * 仅在用户未手动上滑浏览历史时触发自动滚动
 */
export function useAutoScroll<T>(dependency: T) {
  const containerRef = useRef<HTMLDivElement>(null)
  const isUserScrolling = useRef(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el
      // 距离底部 80px 以内认为在"底部"
      isUserScrolling.current = scrollHeight - scrollTop - clientHeight > 80
    }

    el.addEventListener('scroll', handleScroll, { passive: true })
    return () => el.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (!isUserScrolling.current) {
      containerRef.current?.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: 'smooth',
      })
    }
  }, [dependency])

  return containerRef
}
