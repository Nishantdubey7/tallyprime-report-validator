import { useState } from "react"
import { useSWRConfig } from "swr"
import { RefreshCw, Loader2, CheckCircle2, TrendingUp, Scale } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/field"
import { Badge } from "@/components/ui/badge"
import { ErrorState } from "@/components/common/states"
import { ValuesTable } from "@/components/common/values-table"
import {
  CompanyField,
  PeriodFields,
  buildPeriodPayload,
  type RequestParams,
} from "@/components/common/request-fields"
import { api, ApiError } from "@/lib/api"
import { REPORTS_KEY } from "@/lib/hooks"
import { REPORT_TYPES, DEFAULT_COMPANY } from "@/lib/constants"
import { useToast } from "@/components/ui/toast"
import { formatDate } from "@/lib/utils"
import type { ReportType, SyncedReport } from "@/lib/types"

export function SyncPage() {
  const { toast } = useToast()
  const { mutate } = useSWRConfig()

  const getCurrentMonthDates = () => {
  const now = new Date()

  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  )

  const end = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0
  )

  const formatDate = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")

    return `${year}-${month}-${day}`
  }

  return {
    fromDate: formatDate(start),
    toDate: formatDate(end),
  }
}

const currentMonth = getCurrentMonthDates()

const [params, setParams] = useState({
  company: DEFAULT_COMPANY,
  period: "this_month",
  fromDate: currentMonth.fromDate,
  toDate: currentMonth.toDate,
})
  const [selectedTypes, setSelectedTypes] = useState<ReportType[]>([...REPORT_TYPES])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SyncedReport[] | null>(null)

  const toggleType = (type: ReportType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    )
  }

  const canSubmit = params.company.trim().length > 0 && selectedTypes.length > 0 && !loading

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      const res = await api.sync({
        company: params.company.trim(),
        reportTypes: selectedTypes,
        ...buildPeriodPayload(params),
      })
      setResult(res.syncedReports)
      toast({
        variant: "success",
        title: "Sync complete",
        description: `${res.syncedReports.length} report${
          res.syncedReports.length === 1 ? "" : "s"
        } extracted and stored.`,
      })
      // Refresh the shared stored-reports cache so the dashboard updates.
      mutate(REPORTS_KEY)
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to sync reports."
      setError(message)
      toast({ variant: "error", title: "Sync failed", description: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sync Reports"
        subtitle="Extract Profit and Loss and Balance Sheet values from TallyPrime and store them in SQLite."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Sync Configuration</CardTitle>
            <CardDescription>
              Choose a company, reporting period, and the reports to extract.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <CompanyField
                value={params.company}
                onChange={(company) => setParams({ ...params, company })}
                disabled={loading}
              />

              <PeriodFields
  params={params}
  onChange={setParams}
  disabled={loading}
/>

              <div className="flex flex-col gap-2">
                <Label>Report selection</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {REPORT_TYPES.map((type) => {
                    const checked = selectedTypes.includes(type)
                    const isPL = type === "Profit and Loss"
                    return (
                      <label
                        key={type}
                        className={`flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm transition-colors ${
                          checked
                            ? "border-primary/50 bg-primary/10"
                            : "border-border bg-secondary/20 hover:bg-secondary/40"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="size-4 accent-[hsl(var(--primary))]"
                          checked={checked}
                          disabled={loading}
                          onChange={() => toggleType(type)}
                        />
                        <span className="flex items-center gap-2 font-medium text-foreground">
                          {isPL ? (
                            <TrendingUp className="size-4 text-accent" />
                          ) : (
                            <Scale className="size-4 text-warning" />
                          )}
                          {type}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>

              <Button type="submit" disabled={!canSubmit} className="w-full">
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Syncing…
                  </>
                ) : (
                  <>
                    <RefreshCw />
                    Sync Reports
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-3">
          {error && <ErrorState message={error} />}

          {loading && !result && (
            <Card>
              <CardContent className="flex items-center gap-3 py-10 text-muted-foreground">
                <Loader2 className="size-5 animate-spin" />
                <span className="text-sm">Contacting TallyPrime and extracting values…</span>
              </CardContent>
            </Card>
          )}

          {result && result.length > 0 && (
            <div className="flex animate-fade-in flex-col gap-4">
              <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-4 py-3">
                <CheckCircle2 className="size-5 text-success" />
                <p className="text-sm font-medium text-foreground">
                  Successfully synced {result.length} report
                  {result.length === 1 ? "" : "s"} to SQLite.
                </p>
              </div>

              {result.map((report) => (
                <Card key={report.reportType}>
                  <CardHeader className="flex-row items-start justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {report.reportType === "Profit and Loss" ? (
                          <TrendingUp className="size-4 text-accent" />
                        ) : (
                          <Scale className="size-4 text-warning" />
                        )}
                        {report.reportType}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {formatDate(report.fromDate)} — {formatDate(report.toDate)}
                      </CardDescription>
                    </div>
                    <Badge variant="success">
                      {Object.keys(report.values).length} accounts
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <ValuesTable values={report.values} />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {!loading && !result && !error && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                <RefreshCw className="size-7 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">Ready to sync</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Configure the form and run a sync. Extracted financial values will appear here.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
