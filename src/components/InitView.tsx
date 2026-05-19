// src/components/InitView.tsx
// 初始连接视图 — Glassmorphism 风格的连接面板
import { useState, useCallback } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  Monitor,
  Smartphone,
  Wifi,
  ArrowRight,
  Loader2,
  Zap,
} from 'lucide-react'
import { useChatStore } from '@/stores/useChatStore'
import { useNetworkInfo } from '@/hooks/useNetworkInfo'

const WS_PORT = 8888

export function InitView() {
  const [mode, setMode] = useState<'select' | 'host' | 'join'>('select')
  const [manualIp, setManualIp] = useState(
    window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' 
      ? window.location.hostname 
      : ''
  )
  const connectionStatus = useChatStore((s) => s.connectionStatus)
  const connect = useChatStore((s) => s.connect)
  const disconnect = useChatStore((s) => s.disconnect)
  const { lanIp } = useNetworkInfo()

  // 网页访问地址（用于生成二维码）
  const clientUrl = lanIp ? `http://${lanIp}:${window.location.port || '5173'}` : ''
  // WebSocket 地址（内部通信）
  const wsUrl = lanIp ? `ws://${lanIp}:${WS_PORT}` : ''

  const handleJoin = useCallback(() => {
    const ip = manualIp.trim()
    if (!ip) return
    const url = ip.startsWith('ws://') ? ip : `ws://${ip}:${WS_PORT}`
    connect(url)
  }, [manualIp, connect])

  const handleJoinViaQr = useCallback(() => {
    if (wsUrl) connect(wsUrl)
  }, [wsUrl, connect])

  const handleBack = useCallback(() => {
    disconnect()
    setMode('select')
  }, [disconnect])

  const isConnecting = connectionStatus === 'connecting'

  return (
    <div className="flex-1 flex items-center justify-center p-4 relative overflow-hidden">
      {/* 背景装饰 */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-primary-400/8 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Logo 与标题 */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-600/20 border border-primary-500/30 mb-4">
            <Zap className="w-8 h-8 text-primary-400" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary-300 via-primary-400 to-primary-500 bg-clip-text text-transparent">
            LAN-Chat
          </h1>
          <p className="text-text-secondary mt-2 text-sm">
            局域网即时通讯 · 像聊天一样传文件
          </p>
        </div>

        {/* 模式选择 */}
        {mode === 'select' && (
          <div className="space-y-3 animate-fade-in">
            <button
              id="btn-host-mode"
              onClick={() => setMode('host')}
              className="glass w-full p-5 rounded-2xl flex items-center gap-4 hover:bg-[var(--color-glass-hover)] transition-all duration-200 cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-xl bg-primary-600/20 flex items-center justify-center group-hover:bg-primary-600/30 transition-colors">
                <Monitor className="w-6 h-6 text-primary-400" />
              </div>
              <div className="text-left flex-1">
                <div className="font-semibold text-text-primary">
                  创建房间
                </div>
                <div className="text-xs text-text-secondary mt-0.5">
                  在电脑端生成二维码，等待手机扫码连接
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-primary-400 transition-colors" />
            </button>

            <button
              id="btn-join-mode"
              onClick={() => setMode('join')}
              className="glass w-full p-5 rounded-2xl flex items-center gap-4 hover:bg-[var(--color-glass-hover)] transition-all duration-200 cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-xl bg-primary-600/20 flex items-center justify-center group-hover:bg-primary-600/30 transition-colors">
                <Smartphone className="w-6 h-6 text-primary-400" />
              </div>
              <div className="text-left flex-1">
                <div className="font-semibold text-text-primary">
                  加入房间
                </div>
                <div className="text-xs text-text-secondary mt-0.5">
                  输入房间 IP 地址或扫码连接
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-primary-400 transition-colors" />
            </button>
          </div>
        )}

        {/* 主机模式 — 二维码展示 */}
        {mode === 'host' && (
          <div className="glass rounded-2xl p-6 animate-fade-in-scale">
            <button
              onClick={handleBack}
              className="text-xs text-text-secondary hover:text-text-primary transition-colors mb-4 cursor-pointer"
            >
              ← 返回
            </button>

            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-success/10 text-success text-xs font-medium mb-5">
                <Wifi className="w-3.5 h-3.5" />
                WebSocket 服务运行中
              </div>

              {clientUrl ? (
                <>
                  <div className="bg-white rounded-xl p-4 inline-block mb-4">
                    <QRCodeSVG
                      value={clientUrl}
                      size={200}
                      level="M"
                      bgColor="#ffffff"
                      fgColor="#1a1a25"
                    />
                  </div>
                  <p className="text-text-secondary text-sm">
                    手机扫描二维码连接
                  </p>
                  <div className="mt-3 px-4 py-2 rounded-lg bg-surface-700 text-text-secondary text-xs font-mono select-all">
                    {clientUrl}
                  </div>

                  {/* 同时也可以作为客户端连接自己（调试用） */}
                  <button
                    onClick={handleJoinViaQr}
                    disabled={isConnecting}
                    className="mt-4 w-full py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-medium text-sm transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isConnecting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : null}
                    直接连接（调试）
                  </button>
                </>
              ) : (
                <div className="py-8">
                  <Loader2 className="w-8 h-8 text-primary-400 animate-spin mx-auto" />
                  <p className="text-text-secondary text-sm mt-3">
                    正在检测局域网 IP...
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 客户端模式 — 手动输入 IP */}
        {mode === 'join' && (
          <div className="glass rounded-2xl p-6 animate-fade-in-scale">
            <button
              onClick={handleBack}
              className="text-xs text-text-secondary hover:text-text-primary transition-colors mb-4 cursor-pointer"
            >
              ← 返回
            </button>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="ip-input"
                  className="block text-sm font-medium text-text-primary mb-2"
                >
                  输入房间地址
                </label>
                <input
                  id="ip-input"
                  type="text"
                  value={manualIp}
                  onChange={(e) => setManualIp(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                  placeholder="例如 192.168.1.100"
                  className="w-full px-4 py-3 rounded-xl bg-surface-700 border border-surface-500 text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all text-sm"
                  autoComplete="off"
                  autoFocus
                />
                <p className="text-xs text-text-muted mt-1.5">
                  输入对方显示的局域网 IP，端口默认 {WS_PORT}
                </p>
              </div>

              <button
                id="btn-connect"
                onClick={handleJoin}
                disabled={!manualIp.trim() || isConnecting}
                className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-semibold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    连接中...
                  </>
                ) : (
                  <>
                    <Wifi className="w-4 h-4" />
                    连接
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
