// src/App.tsx
// LAN-Chat 根组件 — 根据连接状态切换 InitView / ChatView
import { useChatStore } from '@/stores/useChatStore'
import { InitView } from '@/components/InitView'
import { ChatView } from '@/components/ChatView'

function App() {
  const connectionStatus = useChatStore((s) => s.connectionStatus)
  const isConnected = connectionStatus === 'connected'

  return (
    <div className="h-dvh flex flex-col bg-surface-900">
      {isConnected ? <ChatView /> : <InitView />}
    </div>
  )
}

export default App
