// src/components/ChatHeader.tsx
// 聊天室顶部 Header — 连接状态、对方设备信息、断开按钮
import { LogOut, Wifi, WifiOff, Trash2 } from 'lucide-react'
import { useChatStore } from '@/stores/useChatStore'

export function ChatHeader() {
  const connectionStatus = useChatStore((s) => s.connectionStatus)
  const peerDevice = useChatStore((s) => s.peerDevice)
  const disconnect = useChatStore((s) => s.disconnect)
  const clearMessages = useChatStore((s) => s.clearMessages)
  const messages = useChatStore((s) => s.messages)

  const isConnected = connectionStatus === 'connected'

  return (
    <header className="glass-subtle px-4 py-3 flex items-center justify-between safe-top shrink-0">
      <div className="flex items-center gap-3">
        {/* 连接状态指示灯 */}
        <div className="relative">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              isConnected ? 'bg-success' : 'bg-danger'
            }`}
          />
          {isConnected && (
            <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-success animate-ping opacity-75" />
          )}
        </div>

        <div>
          <div className="flex items-center gap-2">
            {isConnected ? (
              <Wifi className="w-4 h-4 text-success" />
            ) : (
              <WifiOff className="w-4 h-4 text-danger" />
            )}
            <span className="text-sm font-medium text-text-primary">
              {peerDevice?.name ?? '等待连接...'}
            </span>
          </div>
          <span className="text-xs text-text-muted">
            {isConnected ? '已连接 · 局域网直连' : '连接已断开'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {messages.length > 0 && (
          <button
            onClick={() => {
              if (window.confirm('确定要清空聊天记录吗？这会释放设备内存。')) {
                clearMessages()
              }
            }}
            className="p-2 rounded-lg hover:bg-surface-500/50 text-text-muted hover:text-danger transition-colors cursor-pointer"
            title="清空记录"
            aria-label="清空记录"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        )}
        <button
          id="btn-disconnect"
          onClick={disconnect}
          className="p-2 rounded-lg hover:bg-surface-500/50 text-text-muted hover:text-danger transition-colors cursor-pointer"
          title="断开连接"
          aria-label="断开连接"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </header>
  )
}
