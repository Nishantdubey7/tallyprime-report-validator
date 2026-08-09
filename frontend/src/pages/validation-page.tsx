import { useState } from "react"
import {
  ShieldCheck,
  Loader2,
  CheckCircle2,
  XCircle,
  Database,
  Cloud,
  GitCompareArrows,
  Info,
} from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label, Select } from "@/components/ui/field"
import { Badge } from "@/components/ui/badge"
import { ErrorState } from "@/components/common/states"
import { ComparisonTable } from "@/components/validation/comparison-table"
import {
  CompanyField,
  PeriodFields,
  buildPeriodPayload,
  type RequestParams,
} from "@/components/common/request-fields"
import { api, ApiError } from "@/lib/api"
import { REPORT_TYPES, DEFAULT_COMPANY } from "@/lib/constants"
import { useToast } from "@/components/ui/toast"
import { formatDate } from "@/lib/utils"
import type { ReportType, ValidationResponse } from "@/lib/types"

export function ValidationPage() {
  const { toast } = useToast()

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
  const [reportType, setReportType] = useState<ReportType>("Profit and Loss")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ValidationResponse | null>(null)

  const canSubmit = params.company.trim().length > 0 && !loading

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      const res = await api.validate({
        company: params.company.trim(),
        reportType,
        ...buildPeriodPayload(params),
      })
      setResult(res)
      if (res.valid) {
        toast({
          variant: "success",
          title: "Validation passed",
          description: `${res.reportType} matches TallyPrime.`,
        })
      } else {
        toast({
          variant: "error",
          title: "Validation failed",
          description:
            res.reason ?? `${res.differences?.length ?? 0} difference(s) detected.`,
        })
      }
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to validate report."
      setError(message)
      toast({ variant: "error", title: "Validation error", description: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Validation"
        subtitle="Re-fetch a report from TallyPrime and compare it against the values stored in SQLite."
      />

      <div className="flex items-start gap-3 rounded-lg border border-accent/30 bg-accent/10 p-4">
        <Info className="mt-0.5 size-4 shrink-0 text-accent" />
        <p className="text-sm text-muted-foreground">
          Validation fetches a <span className="font-medium text-foreground">fresh response
          from TallyPrime</span> and compares it, account by account, with the{" "}
          <span className="font-medium text-foreground">values stored in SQLite</span> during
          the last sync. A report passes only when every account matches.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Validation Request</CardTitle>
            <CardDescription>Select a company, period, and report to validate.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <CompanyField
                value={params.company}
                onChange={(company) => setParams({ ...params, company })}
                disabled={loading}
              />

              <PeriodFields params={params} onChange={setParams} disabled={loading} />

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reportType">Report type</Label>
                <Select
                  id="reportType"
                  value={reportType}
                  disabled={loading}
                  onChange={(e) => setReportType(e.target.value as ReportType)}
                >
                  {REPORT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </div>

              <Button type="submit" disabled={!canSubmit} className="w-full">
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Validating…
                  </>
                ) : (
                  <>
                    <ShieldCheck />
                    Run Validation
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-3">
          {error && <ErrorState message={error} />}

          {loading && (
            <Card>
              <CardContent className="flex items-center gap-3 py-10 text-muted-foreground">
                <Loader2 className="size-5 animate-spin" />
                <span className="text-sm">Fetching fresh values from TallyPrime…</span>
              </CardContent>
            </Card>
          )}

          {result && !loading && <ValidationResult result={result} />}

          {!loading && !result && !error && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                <GitCompareArrows className="size-7 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">No validation yet</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Run a validation to compare stored SQLite values against a fresh TallyPrime
                  response.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function ValidationResult({ result }: { result: ValidationResponse }) {
  const { valid, differences = [], storedValues, tallyValues } = result

  // No stored report case.
  if (!storedValues || !tallyValues) {
    return (
      <Card className="border-warning/40 animate-fade-in">
        <CardContent className="flex items-start gap-3 py-6">
          <XCircle className="mt-0.5 size-6 text-warning" />
          <div>
            <p className="text-sm font-semibold text-foreground">Cannot validate</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.reason ?? "No stored report exists for this selection. Run a sync first."}
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex animate-fade-in flex-col gap-4">
      <Card className={valid ? "border-success/40" : "border-destructive/40"}>
        <CardContent className="flex flex-col gap-4 py-6">
          <div className="flex items-center gap-4">
            <div
              className={`flex size-14 items-center justify-center rounded-xl [&_svg]:size-7 ${
                valid ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
              }`}
            >
              {valid ? <CheckCircle2 /> : <XCircle />}
            </div>
            <div>
              <p
                className={`text-xl font-bold ${
                  valid ? "text-success" : "text-destructive"
                }`}
              >
                {valid ? "✓ Validation Passed" : "✗ Validation Failed"}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {valid
                  ? `${result.reportType} stored values match TallyPrime exactly.`
                  : `${differences.length} account${
                      differences.length === 1 ? "" : "s"
                    } differ from TallyPrime.`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Meta label="Report" value={result.reportType} />
            <Meta label="Company" value={result.company ?? "—"} />
            <Meta label="From Date" value={formatDate(result.fromDate)} mono />
            <Meta label="To Date" value={formatDate(result.toDate)} mono />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <GitCompareArrows className="size-4 text-muted-foreground" />
            <CardTitle>Comparison</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              <Database className="size-3" />
              Stored
            </Badge>
            <Badge variant="outline">
              <Cloud className="size-3" />
              Tally
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <ComparisonTable
            storedValues={storedValues}
            tallyValues={tallyValues}
            differences={differences}
          />
          {differences.length > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              Highlighted rows indicate accounts where the stored SQLite value differs from the
              fresh TallyPrime value.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function Meta({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="rounded-md border border-border bg-secondary/20 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 text-sm font-medium text-foreground ${mono ? "font-mono" : ""}`}>
        {value}
      </p>
    </div>
  )
}
