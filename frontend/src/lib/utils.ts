import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Format a numeric financial value with thousands separators. */
export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—"
  }
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value))
}

/** Format a millisecond epoch (or ISO string) into a readable timestamp. */
export function formatTimestamp(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—"
  const date = typeof value === "number" ? new Date(value) : new Date(Number(value) || value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/** Format a YYYY-MM-DD date string for display. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

/** Convert a period key like "this_month" to a human label. */
export function formatPeriod(period: string | null | undefined): string {
  if (!period) return "—"
  const map: Record<string, string> = {
    this_month: "This Month",
    current_month: "This Month",
    last_month: "Last Month",
    previous_month: "Last Month",
    two_months_ago: "Two Months Ago",
  }
  return map[period] ?? period.replace(/_/g, " ")
}
