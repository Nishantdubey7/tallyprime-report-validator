import { RefreshCw, TrendingUp, Scale, ArrowRight } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ConnectionStatus } from "@/components/dashboard/connection-status"
import { SummaryCards } from "@/components/dashboard/summary-cards"
import { ReportsTable } from "@/components/common/reports-table"
import { EmptyState } from "@/components/common/states"
import { ErrorState } from "@/components/common/states"
import { useStoredReports } from "@/lib/hooks"
import type { NavKey } from "@/lib/constants"

export function DashboardPage({ onNavigate }: { onNavigate: (key: NavKey) => void }) {
  const { data, error, isLoading, mutate } = useStoredReports()
  const reports = data?.reports ?? []
  const recent = reports.slice(0, 6)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dashboard"
        subtitle="Overview of extracted, stored, and validated TallyPrime financial reports."
        actions={
          <Button onClick={() => onNavigate("sync")}>
            <RefreshCw />
            Sync Reports
          </Button>
        }
      />

      <ConnectionStatus />

      <SummaryCards reports={reports} isLoading={isLoading} />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent Reports</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("stored")}>
              View all
              <ArrowRight />
            </Button>
          </CardHeader>
          <CardContent>
            {error ? (
              <ErrorState message={error.message} onRetry={() => mutate()} />
            ) : isLoading ? (
              <ReportsTable reports={[]} isLoading showStatus />
            ) : recent.length === 0 ? (
              <EmptyState
                title="No reports stored yet"
                description="Sync your first Profit and Loss or Balance Sheet report to populate the dashboard."
                action={
                  <Button size="sm" onClick={() => onNavigate("sync")}>
                    <RefreshCw />
                    Sync Reports
                  </Button>
                }
              />
            ) : (
              <ReportsTable reports={recent} showStatus />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <QuickAction
              icon={<RefreshCw />}
              title="Sync Reports"
              description="Extract fresh values from TallyPrime and store them."
              onClick={() => onNavigate("sync")}
            />
            <QuickAction
              icon={<TrendingUp />}
              title="Validate P&L"
              description="Compare stored Profit and Loss values with Tally."
              onClick={() => onNavigate("validation")}
            />
            <QuickAction
              icon={<Scale />}
              title="Validate Balance Sheet"
              description="Compare stored Balance Sheet values with Tally."
              onClick={() => onNavigate("validation")}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function QuickAction({
  icon,
  title,
  description,
  onClick,
}: {
  icon: React.ReactNode
  title: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="group flex items-center gap-3 rounded-md border border-border bg-secondary/20 p-3 text-left transition-colors hover:border-primary/40 hover:bg-secondary/50"
    >
      <span className="flex size-9 items-center justify-center rounded-md bg-primary/15 text-primary [&_svg]:size-4">
        {icon}
      </span>
      <span className="flex-1">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </button>
  )
}
