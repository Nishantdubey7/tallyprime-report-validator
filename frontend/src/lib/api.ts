import type {
  HealthResponse,
  ReportsResponse,
  SyncRequest,
  SyncResponse,
  ValidateRequest,
  ValidationResponse,
} from "./types"

/**
 * Base URL for the existing TallyPrime backend.
 * Configure via VITE_API_BASE_URL; defaults to the local dev backend.
 */
export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? ""
/**
 * Error thrown for any non-2xx response.
 */
export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response

  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(init?.headers ?? {}),
        ...(init?.body
          ? { "Content-Type": "application/json" }
          : {}),
      },
    })
  } catch {
    throw new ApiError(
      `Unable to reach the backend at ${API_BASE_URL}. Make sure it is running.`,
      0,
    )
  }

  let body: unknown = null

  const text = await res.text()

  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }

  if (!res.ok) {
    const message =
      (body as { error?: string })?.error ||
      (typeof body === "string" ? body : "") ||
      `Request failed with status ${res.status}`

    throw new ApiError(message, res.status)
  }

  return body as T
}

export const api = {
  health: () => request<HealthResponse>("/api/health"),

  sync: (payload: SyncRequest) =>
    request<SyncResponse>("/api/tally/sync", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  validate: (payload: ValidateRequest) =>
    request<ValidationResponse>("/api/tally/validate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  reports: () => request<ReportsResponse>("/api/tally/reports"),
}
