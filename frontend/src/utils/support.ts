export function createId(prefix: string) {
  const randomId =
    globalThis.crypto?.randomUUID?.().slice(0, 8) ??
    Math.random().toString(36).slice(2, 10)

  return `${prefix}_${randomId}`
}

export function formatDate(value?: string | null) {
  if (!value) {
    return "Not recorded"
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

export function formatScore(
  value?: number | null,
  mode: "percent" | "distance" = "percent"
) {
  if (value === null || value === undefined) {
    return "n/a"
  }

  if (mode === "distance") {
    return value.toFixed(3)
  }

  return `${Math.round(value * 100)}%`
}

export function getErrorMessage(error: unknown) {
  if (typeof error !== "object" || !error) {
    return "Request failed. Please try again."
  }

  if ("code" in error && error.code === "ECONNABORTED") {
    return "The support service took too long to respond. Please try again."
  }

  if ("response" in error) {
    const response = error.response as {
      data?: {
        detail?: unknown
        message?: unknown
      }
      status?: number
    }
    const detail = response.data?.detail ?? response.data?.message

    if (typeof detail === "string" && detail.trim()) {
      return detail
    }

    if (response.status && response.status >= 500) {
      return "The support service had a problem. Please try again."
    }
  }

  if ("message" in error && typeof error.message === "string") {
    if (error.message.toLowerCase().includes("timeout")) {
      return "The support service took too long to respond. Please try again."
    }

    if (error.message.toLowerCase().includes("network")) {
      return "Could not reach the support service. Check that the backend is running."
    }

    return error.message
  }

  return "Request failed. Please try again."
}

export function statusVariant(status?: string | null) {
  if (!status) {
    return "outline"
  }

  if (status.toLowerCase() === "open") {
    return "destructive"
  }

  return "secondary"
}
