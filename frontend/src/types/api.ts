export type ChatRole = "user" | "assistant" | "system"

export type ChatHistoryItem = {
  role: ChatRole
  content: string
}

export type ChatRequest = {
  user_id: string
  conversation_id: string
  message: string
  chat_history: ChatHistoryItem[]
}

export type ChatResponse = {
  answer: string | null
  confidence: number | null
  should_escalate: boolean
  escalation_reason: string | null
  ticket_id: string | null
  cache_hit: boolean
  cache_score: number | null
  retrieval_score: number | null
  tools_used: string[]
}

export type Ticket = {
  id: string
  conversation_id: string | null
  user_id: string | null
  user_query: string
  answer: string | null
  reason: string
  status: string
  priority: string
  confidence: number | null
  created_at: string
}

export type InteractionLog = {
  id: string
  user_id: string | null
  conversation_id: string | null
  user_query: string
  answer: string | null
  cache_hit: boolean
  cache_score: number | null
  retrieval_score: number | null
  should_escalate: boolean
  escalation_reason: string | null
  ticket_id: string | null
  tools_used: string[] | null
  error: string | null
  created_at: string
}

export type HealthResponse = {
  status: string
  service: string
}

export type IngestResponse = {
  message: string
}
