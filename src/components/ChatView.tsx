// src/components/ChatView.tsx
// 聊天室主视图 — 组合 Header + MessageList + Input
import { ChatHeader } from './ChatHeader'
import { MessageList } from './MessageList'
import { ChatInput } from './ChatInput'

export function ChatView() {
  return (
    <div className="flex-1 flex flex-col h-dvh">
      <ChatHeader />
      <MessageList />
      <ChatInput />
    </div>
  )
}
