import type { ReportType } from "./types"

export const REPORT_TYPES: ReportType[] = ["Profit and Loss", "Balance Sheet"]

export const DEFAULT_COMPANY = "Venkateshwara Traders"

export const PERIOD_OPTIONS = [
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "two_months_ago", label: "Two Months Ago" },
  { value: "custom", label: "Custom Range" },
] as const

export type NavKey =
  | "dashboard"
  | "sync"
  | "validation"
  | "stored"
  | "bs"
  | "pl"
