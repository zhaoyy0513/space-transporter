// src/hooks/useNetworkInfo.ts
import { useState, useEffect } from 'react'

const WS_PORT = 8888

/**
 * 从 WebSocket 服务器的 HTTP 端点获取局域网 IP
 * 比 WebRTC 探测可靠得多 — 现代浏览器已阻止 ICE candidate 暴露局域网 IP
 */
export function useNetworkInfo() {
  const [lanIp, setLanIp] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const hostname = window.location.hostname

    async function fetchNetworkInfo() {
      try {
        const res = await fetch(`http://${hostname}:${WS_PORT}/api/network-info`)
        if (!res.ok) throw new Error('fetch failed')
        const data = await res.json()
        if (!cancelled) {
          setLanIp(data.lanIp ?? '')
        }
      } catch {
        // WS 服务器可能还没启动，静默降级
        if (!cancelled) setLanIp('')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchNetworkInfo()
    return () => { cancelled = true }
  }, [])

  return { lanIp, loading }
}
