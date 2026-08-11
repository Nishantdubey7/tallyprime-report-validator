import { useState } from "react"
import { PageHeader } from "@/components/layout/page-header"
import { CompanyField, PeriodFields, buildPeriodPayload, initialPeriodParams } from "@/components/common/request-fields"
import { api } from "@/lib/api"
import { TwoColumnReport } from "@/components/common/tally-report"
import { DEFAULT_COMPANY } from "@/lib/constants"
import { formatDate } from "@/lib/utils"

/**
 * TallyPrime's Balance Sheet HTTP/XML response uses a signed ledger
 * convention: Liabilities/Capital (natural Cr balance) come back positive,
 * Assets (natural Dr balance) come back negative. TallyPrime's own report
 * always displays both columns as positive magnitudes, so the sign itself
 * is what tells us which side an account belongs on — not a name-based
 * guess. Negative raw values are Assets (displayed as their magnitude);
 * non-negative raw values are Liabilities/Capital (displayed as-is).
 *
 * Rows are otherwise kept in the exact sequence TallyPrime's XML returns
 * them (BSNAME/BSAMT pair order), which is how the live TallyPrime screen
 * orders each column — e.g. Capital Account, Loans (Liability), Current
 * Liabilities, Difference in opening balances on the Liabilities side.
 *
 * One documented exception: TallyPrime's own Balance Sheet screen always
 * renders "Profit & Loss A/c" as the LAST row of whichever column it lands
 * in (after Fixed Assets/Investments/Current Assets when it's a debit
 * carry-forward), even though it appears earlier in the raw XML sequence
 * (right after the Liabilities rows, before Fixed Assets). That's a fixed
 * TallyPrime layout convention — not a guess — so it's re-positioned to the
 * end of its column after the sign-based split, without changing its side,
 * its value, or the relative order of any other row.
 */
function splitBalance(values: Record<string, number | null | undefined>) {
  const left: { name: string; value: number | null | undefined }[] = []
  const right: { name: string; value: number | null | undefined }[] = []

  const normalizeName = (name: string) =>
    String(name ?? "")
      .replace(/[\s\u00A0]+/g, " ")
      .trim()
      .toLowerCase()

  Object.entries(values).forEach(([name, raw]) => {
    if (raw === null || raw === undefined) return

    const value = Number(raw)
    if (!Number.isFinite(value)) return

    const normalized = normalizeName(name)

    // TallyPrime displays this row on the Liabilities side.
    if (normalized.includes("difference in opening balances")) {
      left.push({
        name: "Difference in opening balances",
        value: Math.abs(value),
      })
      return
    }

    // Tally's Balance Sheet XML convention:
    // positive = Liabilities / Capital
    // negative = Assets
    if (value >= 0) {
      left.push({
        name,
        value: Math.abs(value),
      })
    } else {
      right.push({
        name,
        value: Math.abs(value),
      })
    }
  })

  // TallyPrime displays Profit & Loss A/c at the bottom
  // of whichever side it belongs to.
  const moveProfitAndLossLast = (
    rows: { name: string; value: number | null | undefined }[]
  ) => {
    const index = rows.findIndex(
      (row) => normalizeName(row.name) === "profit & loss a/c"
    )

    if (index !== -1 && index !== rows.length - 1) {
      const [profitAndLoss] = rows.splice(index, 1)
      rows.push(profitAndLoss)
    }

    return rows
  }

  return {
    left: moveProfitAndLossLast(left),
    right: moveProfitAndLossLast(right),
  }
}

export function BalanceSheetPage() {
  const [params, setParams] = useState(() => initialPeriodParams(DEFAULT_COMPANY))

  const [loading, setLoading] = useState(false)
  // Values shown on this page always come straight from a live TallyPrime
  // fetch (POST /api/tally/sync -> tallyClient -> extractReportValues),
  // the same call that also persists the report. This page previously
  // read `/api/tally/validate`'s `storedValues`, which is whatever the
  // *last* sync happened to save — if that sync ran before a data change
  // in TallyPrime (or before an extraction fix), this screen would keep
  // showing that stale snapshot forever, even though the live TallyPrime
  // report was already correct. Reading the fresh `values` returned by
  // /sync guarantees this screen always reflects TallyPrime's current
  // report, exactly as required.
  const [liveValues, setLiveValues] = useState<Record<string, number> | null>(null)
  const [companyLabel, setCompanyLabel] = useState<string | undefined>(undefined)

  async function handleFetch(e?: React.FormEvent) {
    e?.preventDefault()
    setLoading(true)
    setLiveValues(null)
    try {
      const res = await api.sync({
        company: params.company,
        reportTypes: ["Balance Sheet"],
        ...buildPeriodPayload(params),
      })

      console.log("BALANCE SHEET SYNC RESPONSE:", res)
      console.log("BALANCE SHEET VALUES:", res.syncedReports[0]?.values)

      setLiveValues(res.syncedReports[0]?.values ?? null)
      setCompanyLabel(params.company)
    } catch (err) {
      setLiveValues(null)
    } finally {
      setLoading(false)
    }
  }

  const leftRight = liveValues
  ? (() => {
      const split = splitBalance(liveValues)

      const leftTotal = split.left.reduce(
        (sum, row) => sum + Number(row.value || 0),
        0
      )

      const rightTotal = split.right.reduce(
        (sum, row) => sum + Number(row.value || 0),
        0
      )

      const difference = Math.abs(rightTotal - leftTotal)

      if (
        difference > 0.005 &&
        !split.left.some(
          row =>
            row.name.trim().toLowerCase() ===
            "difference in opening balances"
        )
      ) {
        split.left.push({
          name: "Difference in opening balances",
          value: difference,
        })
      }

      return split
    })()
  : { left: [], right: [] }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Balance Sheet" subtitle="Two-column Balance Sheet report" />

      <form onSubmit={handleFetch} className="flex gap-4">
        <div className="flex-1">
          <CompanyField value={params.company} onChange={(c) => setParams({ ...params, company: c })} />
        </div>
        <div className="w-96">
          <PeriodFields params={params} onChange={setParams} />
        </div>
        <div>
          <button type="submit" className="rounded-sm px-3 py-2 tally-header text-sm">
            {loading ? "Loading…" : "Load"}
          </button>
        </div>
      </form>

      {liveValues ? (
        <TwoColumnReport
          title="Balance Sheet"
          company={companyLabel}
          period={`as at ${formatDate(params.toDate)}`}
          leftLabel="Liabilities"
          rightLabel="Assets"
          left={leftRight.left}
          right={leftRight.right}
        />
      ) : (
        <div className="mt-6 text-sm text-muted-foreground">No Balance Sheet loaded. Use Load above.</div>
      )}
    </div>
  )
}

export default BalanceSheetPage
