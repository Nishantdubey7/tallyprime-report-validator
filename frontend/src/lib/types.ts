export type ReportType = "Profit and Loss" | "Balance Sheet"

export type PeriodKey = "this_month" | "last_month" | "two_months_ago" | "custom"

/** Map of financial account name -> numeric value. */
export type ReportValues = Record<string, number>

export interface HealthResponse {
  data: {
    status: string
    uptime: number
    timestamp: number
  }
  meta: Record<string, unknown>
}

/** A single synced report returned from POST /api/tally/sync. */
export interface SyncedReport {
  reportType: ReportType
  period: string
  fromDate: string
  toDate: string
  values: ReportValues
}

export interface SyncResponse {
  syncedReports: SyncedReport[]
}

/** A single difference row from POST /api/tally/validate. */
export interface ValidationDifference {
  key: string
  stored: number | null
  tally: number | null
}

export interface ValidationResponse {
  valid: boolean
  reportType: ReportType
  company?: string
  period: string
  fromDate?: string
  toDate?: string
  storedValues?: ReportValues
  tallyValues?: ReportValues
  differences?: ValidationDifference[]
  /** Present when no stored report exists yet. */
  reason?: string
}

/** A stored report row from GET /api/tally/reports. */
export interface StoredReport {
  report_type: ReportType
  company: string
  period_key: string
  from_date: string
  to_date: string
  updated_at: number
}

export interface ReportsResponse {
  reports: StoredReport[]
}

export interface SyncRequest {
  company: string
  period?: string
  fromDate?: string
  toDate?: string
  reportTypes: ReportType[]
}

export interface ValidateRequest {
  company: string
  period?: string
  fromDate?: string
  toDate?: string
  reportType: ReportType
}
