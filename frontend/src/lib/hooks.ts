import useSWR from "swr"
import { api } from "./api"
import type { HealthResponse, ReportsResponse } from "./types"

/** Health poll used for the connection status card. */
export function useHealth() {
  return useSWR<HealthResponse>("health", () => api.health(), {
    refreshInterval: 15000,
    shouldRetryOnError: true,
    errorRetryInterval: 8000,
  })
}

/** Stored reports list. Mutate this key after a successful sync to refresh. */
export const REPORTS_KEY = "reports"
export function useStoredReports() {
  return useSWR<ReportsResponse>(REPORTS_KEY, () => api.reports())
}
