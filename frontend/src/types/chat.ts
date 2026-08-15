import type { ChatHistoryItem, ChatResponse } from "@/types/api"

export type View = "chat" | "tickets" | "logs" | "knowledge"

export type ChatTurn = ChatHistoryItem & {
  id: string
  createdAt: string
  metadata?: ChatResponse
  failed?: boolean
}
