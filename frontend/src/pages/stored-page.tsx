import { useMemo, useState } from "react"
import { Database, RefreshCw, TrendingUp, Scale } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label, Select } from "@/components/ui/field"
import { Badge } from "@/components/ui/badge"
import { Modal } from "@/components/ui/modal"
import { ReportsTable } from "@/components/common/reports-table"
import { EmptyState, ErrorState } from "@/components/common/states"
import { useStoredReports } from "@/lib/hooks"
import { REPORT_TYPES } from "@/lib/constants"
import { formatDate, formatPeriod, formatTimestamp } from "@/lib/utils"
import type { NavKey } from "@/lib/constants"
import type { StoredReport } from "@/lib/types"

export function StoredPage({ onNavigate }: { onNavigate: (key: NavKey) => void }) {
  const { data, error, isLoading, mutate } = useStoredReports()
  const reports = data?.reports ?? []

  const [typeFilter, setTypeFilter] = useState("all")
  const [companyFilter, setCompanyFilter] = useState("all")
  const [periodFilter, setPeriodFilter] = useState("all")
  const [selected, setSelected] = useState<StoredReport | null>(null)

  const companies = useMemo(
    () => Array.from(new Set(reports.map((r) => r.company))).sort(),
    [reports],
  )
  const periods = useMemo(
    () => Array.from(new Set(reports.map((r) => r.period_key))).sort(),
    [reports],
  )

  const filtered = useMemo(
    () =>
      reports.filter(
        (r) =>
          (typeFilter === "all" || r.report_type === typeFilter) &&
          (companyFilter === "all" || r.company === companyFilter) &&
          (periodFilter === "all" || r.period_key === periodFilter),
      ),
    [reports, typeFilter, companyFilter, periodFilter],
  )

  const hasFilters =
    typeFilter !== "all" || companyFilter !== "all" || periodFilter !== "all"

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Stored Reports"
        subtitle="All Profit and Loss and Balance Sheet reports persisted in SQLite."
        actions={
          <Button variant="outline" onClick={() => mutate()}>
            <RefreshCw />
            Refresh
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-type">Report type</Label>
              <Select
                id="filter-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All types</option>
                {REPORT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-company">Company</Label>
              <Select
                id="filter-company"
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
              >
                <option value="all">All companies</option>
                {companies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-period">Period</Label>
              <Select
                id="filter-period"
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
              >
                <option value="all">All periods</option>
                {periods.map((p) => (
                  <option key={p} value={p}>
                    {formatPeriod(p)}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>
            Reports{" "}
            <span className="text-muted-foreground">({filtered.length})</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <ErrorState message={error.message} onRetry={() => mutate()} />
          ) : isLoading ? (
            <ReportsTable reports={[]} isLoading showStatus />
          ) : reports.length === 0 ? (
            <EmptyState
              icon={<Database />}
              title="No stored reports"
              description="Sync a report to store it in SQLite and see it listed here."
              action={
                <Button size="sm" onClick={() => onNavigate("sync")}>
                  <RefreshCw />
                  Sync Reports
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No reports match your filters"
              description="Try clearing or adjusting the filters above."
              action={
                hasFilters ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setTypeFilter("all")
                      setCompanyFilter("all")
                      setPeriodFilter("all")
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ReportsTable
              reports={filtered}
              showStatus
              onRowClick={(r) => setSelected(r)}
            />
          )}
        </CardContent>
      </Card>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? selected.report_type : "Report"}
        description={selected ? selected.company : undefined}
      >
        {selected && <ReportDetails report={selected} />}
      </Modal>
    </div>
  )
}

function ReportDetails({ report }: { report: StoredReport }) {
  const isPL = report.report_type === "Profit and Loss"
  const rows: { label: string; value: string; mono?: boolean }[] = [
    { label: "Company", value: report.company },
    { label: "Period", value: formatPeriod(report.period_key) },
    { label: "From Date", value: formatDate(report.from_date), mono: true },
    { label: "To Date", value: formatDate(report.to_date), mono: true },
    { label: "Last Updated", value: formatTimestamp(report.updated_at) },
  ]
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span
          className={`flex size-10 items-center justify-center rounded-lg [&_svg]:size-5 ${
            isPL ? "bg-accent/15 text-accent" : "bg-warning/15 text-warning"
          }`}
        >
          {isPL ? <TrendingUp /> : <Scale />}
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">{report.report_type}</p>
          <Badge variant="success" className="mt-1">
            <span className="size-1.5 rounded-full bg-success" />
            Stored in SQLite
          </Badge>
        </div>
      </div>

      <dl className="divide-y divide-border rounded-md border border-border">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between px-4 py-3">
            <dt className="text-sm text-muted-foreground">{row.label}</dt>
            <dd className={`text-sm font-medium text-foreground ${row.mono ? "font-mono" : ""}`}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <p className="text-xs text-muted-foreground">
        The stored account values for this report can be re-validated against a fresh TallyPrime
        response from the Validation page.
      </p>
    </div>
  )
}
