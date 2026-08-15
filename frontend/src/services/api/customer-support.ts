import { apiClient } from "@/services/api/client"
import type {
  ChatRequest,
  ChatResponse,
  HealthResponse,
  IngestResponse,
  InteractionLog,
  Ticket,
} from "@/types/api"

export async function sendChatMessage(payload: ChatRequest) {
  const { data } = await apiClient.post<ChatResponse>("/chat", payload)
  return data
}

export async function getTickets() {
  const { data } = await apiClient.get<Ticket[]>("/tickets")
  return data
}

export async function getLogs() {
  const { data } = await apiClient.get<InteractionLog[]>("/logs")
  return data
}

export async function getHealth() {
  const { data } = await apiClient.get<HealthResponse>("/health")
  return data
}

export async function ingestKnowledgeBase() {
  const { data } = await apiClient.post<IngestResponse>("/ingest")
  return data
}
