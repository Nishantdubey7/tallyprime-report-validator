import { FileStack, TrendingUp, Scale, ShieldCheck } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { StoredReport } from "@/lib/types"

function StatCard({
  label,
  value,
  hint,
  icon,
  tone,
}: {
  label: string
  value: string
  hint?: string
  icon: React.ReactNode
  tone: "primary" | "accent" | "warning" | "success"
}) {
  const tones: Record<typeof tone, string> = {
    primary: "bg-primary/15 text-primary",
    accent: "bg-accent/15 text-accent",
    warning: "bg-warning/15 text-warning",
    success: "bg-success/15 text-success",
  }
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-bold tabular text-foreground">{value}</p>
        </div>
        <div className={`flex size-10 items-center justify-center rounded-lg [&_svg]:size-5 ${tones[tone]}`}>
          {icon}
        </div>
      </div>
      {hint && <p className="mt-3 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  )
}

export function SummaryCards({
  reports,
  isLoading,
}: {
  reports: StoredReport[]
  isLoading: boolean
}) {
  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[122px]" />
        ))}
      </div>
    )
  }

  const total = reports.length
  const pl = reports.filter((r) => r.report_type === "Profit and Loss").length
  const bs = reports.filter((r) => r.report_type === "Balance Sheet").length
  const companies = new Set(reports.map((r) => r.company)).size

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Stored Reports"
        value={String(total)}
        hint={`${companies} ${companies === 1 ? "company" : "companies"} tracked`}
        icon={<FileStack />}
        tone="primary"
      />
      <StatCard
        label="P&L Reports"
        value={String(pl)}
        hint="Profit and Loss statements"
        icon={<TrendingUp />}
        tone="accent"
      />
      <StatCard
        label="Balance Sheet Reports"
        value={String(bs)}
        hint="Balance Sheet statements"
        icon={<Scale />}
        tone="warning"
      />
      <StatCard
        label="Validation Status"
        value={total > 0 ? "Ready" : "Idle"}
        hint={total > 0 ? "Reports available to validate" : "Sync reports to begin"}
        icon={<ShieldCheck />}
        tone="success"
      />
    </div>
  )
}
