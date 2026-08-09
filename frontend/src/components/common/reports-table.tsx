import { TrendingUp, Scale, ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import type { StoredReport } from "@/lib/types"
import { formatDate, formatPeriod, formatTimestamp } from "@/lib/utils"

function ReportTypeCell({ type }: { type: StoredReport["report_type"] }) {
  const isPL = type === "Profit and Loss"
  return (
    <span className="inline-flex items-center gap-2 font-medium text-foreground">
      <span
        className={`flex size-7 items-center justify-center rounded-md [&_svg]:size-3.5 ${
          isPL ? "bg-accent/15 text-accent" : "bg-warning/15 text-warning"
        }`}
      >
        {isPL ? <TrendingUp /> : <Scale />}
      </span>
      {type}
    </span>
  )
}

export function ReportsTable({
  reports,
  isLoading,
  onRowClick,
  showStatus = false,
}: {
  reports: StoredReport[]
  isLoading?: boolean
  onRowClick?: (report: StoredReport) => void
  showStatus?: boolean
}) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-left text-muted-foreground">
            <th className="px-4 py-3 font-medium">Report</th>
            <th className="px-4 py-3 font-medium">Company</th>
            <th className="px-4 py-3 font-medium">Period</th>
            <th className="px-4 py-3 font-medium">From</th>
            <th className="px-4 py-3 font-medium">To</th>
            <th className="px-4 py-3 font-medium">Last Updated</th>
            {showStatus && <th className="px-4 py-3 font-medium">Status</th>}
            {onRowClick && <th className="w-10 px-4 py-3" />}
          </tr>
        </thead>
        <tbody>
          {reports.map((r, i) => (
            <tr
              key={`${r.report_type}-${r.company}-${r.from_date}-${r.to_date}`}
              className={`border-b border-border/60 last:border-b-0 ${
                i % 2 === 1 ? "bg-secondary/15" : ""
              } ${onRowClick ? "cursor-pointer transition-colors hover:bg-secondary/40" : ""}`}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              role={onRowClick ? "button" : undefined}
              onKeyDown={
                onRowClick
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        onRowClick(r)
                      }
                    }
                  : undefined
              }
            >
              <td className="px-4 py-3">
                <ReportTypeCell type={r.report_type} />
              </td>
              <td className="px-4 py-3 text-foreground">{r.company}</td>
              <td className="px-4 py-3">
                <Badge variant="outline">{formatPeriod(r.period_key)}</Badge>
              </td>
              <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                {formatDate(r.from_date)}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                {formatDate(r.to_date)}
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {formatTimestamp(r.updated_at)}
              </td>
              {showStatus && (
                <td className="px-4 py-3">
                  <Badge variant="success">
                    <span className="size-1.5 rounded-full bg-success" />
                    Stored
                  </Badge>
                </td>
              )}
              {onRowClick && (
                <td className="px-4 py-3 text-muted-foreground">
                  <ChevronRight className="size-4" />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
