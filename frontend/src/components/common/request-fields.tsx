import { Label, Input, Select } from "@/components/ui/field"
import { PERIOD_OPTIONS } from "@/lib/constants"

export interface RequestParams {
  company: string
  period: string
  fromDate: string
  toDate: string
}

/** Build the period/date portion of a sync or validate request body. */
export function buildPeriodPayload(params: RequestParams): {
  period?: string
  fromDate?: string
  toDate?: string
} {
  if (params.period === "custom") {
    return { fromDate: params.fromDate, toDate: params.toDate }
  }
  return { period: params.period }
}

function formatDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

/**
 * Resolve the from/to dates for a named reporting period, mirroring the
 * backend's utils/dateRanges.js resolvePeriod logic. Used both to react to
 * period dropdown changes and to seed a page's initial from/to dates, so a
 * page never defaults to "today" for a non-custom period.
 */
export function getPeriodDates(
  period: string,
  fallback?: { fromDate: string; toDate: string },
) {
  const now = new Date()

  if (period === "this_month") {
    return {
      fromDate: formatDate(new Date(now.getFullYear(), now.getMonth(), 1)),
      toDate: formatDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    }
  }

  if (period === "last_month") {
    return {
      fromDate: formatDate(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      toDate: formatDate(new Date(now.getFullYear(), now.getMonth(), 0)),
    }
  }

  if (period === "two_months_ago") {
    return {
      fromDate: formatDate(new Date(now.getFullYear(), now.getMonth() - 2, 1)),
      toDate: formatDate(new Date(now.getFullYear(), now.getMonth() - 1, 0)),
    }
  }

  return fallback ?? { fromDate: formatDate(now), toDate: formatDate(now) }
}

/** Build the initial params state for a report-viewer page's "this_month" default. */
export function initialPeriodParams(company: string, period = "this_month"): RequestParams {
  return { company, period, ...getPeriodDates(period) }
}

export function CompanyField({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="company">Company name</Label>
      <Input
        id="company"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. Venkateshwara Traders"
        autoComplete="off"
      />
    </div>
  )
}

export function PeriodFields({
  params,
  onChange,
  disabled,
}: {
  params: RequestParams
  onChange: (next: RequestParams) => void
  disabled?: boolean
}) {
  const isCustom = params.period === "custom"

  const handlePeriodChange = (period: string) => {
    if (period === "custom") {
      onChange({
        ...params,
        period,
      })
      return
    }

    const dates = getPeriodDates(period, { fromDate: params.fromDate, toDate: params.toDate })

    onChange({
      ...params,
      period,
      ...dates,
    })
  }

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="period">Reporting period</Label>

        <Select
          id="period"
          value={params.period}
          disabled={disabled}
          onChange={(e) => handlePeriodChange(e.target.value)}
        >
          {PERIOD_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fromDate">From date</Label>

          <Input
            id="fromDate"
            type="date"
            value={params.fromDate}
            disabled={disabled || !isCustom}
            onChange={(e) =>
              onChange({
                ...params,
                fromDate: e.target.value,
              })
            }
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="toDate">To date</Label>

          <Input
            id="toDate"
            type="date"
            value={params.toDate}
            disabled={disabled || !isCustom}
            onChange={(e) =>
              onChange({
                ...params,
                toDate: e.target.value,
              })
            }
          />
        </div>
      </div>
    </>
  )
}