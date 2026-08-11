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
    <div className="overflow-x-auto rounded-sm border border-border">
      <table className="w-full min-w-[720px] text-sm tally-compact">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-left text-muted-foreground">
            <th className="font-medium">Report</th>
            <th className="font-medium">Company</th>
            <th className="font-medium">Period</th>
            <th className="font-medium">From</th>
            <th className="font-medium">To</th>
            <th className="font-medium">Last Updated</th>
            {showStatus && <th className="font-medium">Status</th>}
            {onRowClick && <th className="w-10" />}
          </tr>
        </thead>
        <tbody>
          {reports.map((r, i) => (
            <tr
              key={`${r.report_type}-${r.company}-${r.from_date}-${r.to_date}`}
              className={`border-b border-border/60 last:border-b-0 ${
                i % 2 === 1 ? "bg-secondary/10" : ""
              } ${onRowClick ? "cursor-pointer transition-colors hover:bg-secondary/30" : ""}`}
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
              <td>
                <ReportTypeCell type={r.report_type} />
              </td>
              <td className="text-foreground">{r.company}</td>
              <td>
                <Badge variant="outline">{formatPeriod(r.period_key)}</Badge>
              </td>
              <td className="font-mono text-xs text-muted-foreground">{formatDate(r.from_date)}</td>
              <td className="font-mono text-xs text-muted-foreground">{formatDate(r.to_date)}</td>
              <td className="text-muted-foreground">{formatTimestamp(r.updated_at)}</td>
              {showStatus && (
                <td>
                  <Badge variant="success">
                    <span className="size-1.5 rounded-full bg-success" />
                    Stored
                  </Badge>
                </td>
              )}
              {onRowClick && (
                <td className="text-muted-foreground">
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
