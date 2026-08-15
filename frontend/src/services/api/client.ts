import axios from "axios"

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ??
  "http://localhost:8000"

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90_000,
})
