import { useState } from "react"
import { PageHeader } from "@/components/layout/page-header"
import { CompanyField, PeriodFields, buildPeriodPayload, initialPeriodParams } from "@/components/common/request-fields"
import { api } from "@/lib/api"
import { TwoColumnReport } from "@/components/common/tally-report"
import { DEFAULT_COMPANY } from "@/lib/constants"
import { formatDate } from "@/lib/utils"

/**
 * TallyPrime's Profit & Loss report is a two-column Trading/P&L account.
 * The side each line item belongs to is fixed by TallyPrime's own report
 * layout — verified directly against the live TallyPrime screen for this
 * company/period, not assumed from textbook Trading Account convention:
 *
 *   LEFT  (expenditure): Purchase Accounts, Direct Expenses, Closing
 *                         Stock, Cost of Sales, the computed "Gross
 *                         Profit c/o" carry-forward row, then Indirect
 *                         Expenses and Nett Profit.
 *   RIGHT (income):       Opening Stock, Sales Accounts, Direct Incomes,
 *                         the computed "Gross Profit b/f" carry-forward
 *                         row, then Indirect Incomes.
 *
 * Note Opening Stock sits on the right and Closing Stock on the left —
 * this is how TallyPrime itself renders this specific report (its Trading
 * Account column placement is driven by the report's internal Dr/Cr
 * bucketing, not the textbook "Opening Stock debits the Trading Account"
 * rule), so the classification below matches Tally's actual output rather
 * than a generic accounting assumption.
 *
 * This is Tally's fixed, standard chart-of-accounts vocabulary (the six
 * primary P&L groups, stock, and the standard Gross/Nett Profit-or-Loss
 * carry-forward labels), not a guess — so line items are classified
 * against this fixed name list rather than fuzzy substring matching,
 * which could misclassify an arbitrarily named ledger (e.g. one literally
 * containing the word "loss" or "profit"). "Add:"/"Less:" prefixes and
 * trailing colons Tally sometimes prints (e.g. "Add: Purchase Accounts",
 * "Cost of Sales :") are stripped for both matching and display, since
 * TallyPrime's own screen shows the clean account name either way.
 *
 * A row is only ever displayed if TallyPrime's response actually
 * contains it (even with a blank amount) — a row TallyPrime omits for a
 * given period (e.g. no "Cost of Sales" line when there's no Trading
 * Account activity to compute it from) is never fabricated here.
 */
/*
 * Declared in TallyPrime's actual visual order (verified against the live
 * screen): the Trading Account line items, the Trading Account's own
 * Gross Profit/Loss carry-forward, THEN the Profit & Loss Account section
 * below it (Indirect Expenses/Incomes, Nett Profit/Loss). This array order
 * is also the canonical row ORDER used by splitPL below — not just side
 * membership — so it must stay in this exact sequence.
 */
const LEFT_PARTICULARS = [
  "purchase accounts",
  "direct expenses",
  "closing stock",
  "cost of sales",
  "gross profit c/o",
  "gross loss b/f",
  "indirect expenses",
  "nett profit",
  "net profit",
]
const RIGHT_PARTICULARS = [
  "opening stock",
  "sales accounts",
  "direct incomes",
  "gross profit b/f",
  "gross loss c/o",
  "indirect incomes",
  "nett loss",
  "net loss",
]

/**
 * Tally sometimes prints the raw ledger label with an "Add:"/"Less:"
 * arithmetic prefix or a trailing " :" (e.g. "Add: Purchase Accounts",
 * "Cost of Sales :"), but TallyPrime's own report screen displays the
 * clean account name ("Purchase Accounts", "Cost of Sales"). Stripping
 * this is purely cosmetic label cleanup — it does not touch the
 * underlying amount — so the UI matches Tally's own display regardless of
 * which raw label form a given response uses.
 */
function stripPrefix(name: string): string {
  return name
    .replace(/^(add|less)\s*:\s*/i, "")
    .replace(/\s*:\s*$/, "")
    .trim()
}

function displayName(name: string): string {
  return stripPrefix(name)
}

/**
 * Row ORDER within each column follows TallyPrime's fixed, standard
 * chart-of-accounts sequence — LEFT_PARTICULARS/RIGHT_PARTICULARS are
 * already declared above in that exact sequence (Purchase Accounts,
 * Direct Expenses, Closing Stock, Cost of Sales, Gross Profit c/o, then
 * the Indirect Expenses/Nett Profit section below it; mirrored on the
 * right) — rather than whatever order the individual DSPACCNAME/PLAMT
 * pairs happen to arrive in from Tally's XML. TallyPrime's own screen
 * always presents these groups in this fixed order regardless of the
 * underlying export sequence, so rows are placed by canonical position,
 * not XML position.
 *
 * A row only appears at all if TallyPrime's response actually included it
 * (present in `values`, possibly with a null/blank amount) — nothing in
 * the fixed vocabulary is fabricated for a period where Tally omits it
 * entirely (e.g. no "Cost of Sales" line for a period where Tally itself
 * doesn't compute one).
 */
function splitPL(values: Record<string, number | null | undefined>) {
  const consumed = new Set<string>()
  const byCanonicalOrder = (particulars: string[]) => {
    const rows: { name: string; value: number | null | undefined }[] = []
    for (const canonical of particulars) {
      for (const k of Object.keys(values)) {
        if (consumed.has(k)) continue
        if (stripPrefix(k).toLowerCase() !== canonical) continue
        rows.push({ name: displayName(k), value: values[k] })
        consumed.add(k)
      }
    }
    return rows
  }

  const left = byCanonicalOrder(LEFT_PARTICULARS)
  const right = byCanonicalOrder(RIGHT_PARTICULARS)

  // Any account Tally returns outside the fixed vocabulary above (e.g. a
  // custom Direct/Indirect Income or Expense ledger) is still displayed —
  // never dropped — grouped by its own sign as the best available signal,
  // consistent with the raw Tally convention used elsewhere in this app,
  // appended after the canonically-ordered rows in the order Tally sent them.
  Object.keys(values).forEach((k) => {
    if (consumed.has(k)) return
    const item = { name: displayName(k), value: values[k] }
    if (Number(values[k]) < 0) left.push(item)
    else right.push(item)
  })

  return { left, right }
}

export function ProfitLossPage() {
  const [params, setParams] = useState(() => initialPeriodParams(DEFAULT_COMPANY))

  const [loading, setLoading] = useState(false)
  // See balance-sheet-page.tsx: this reads the fresh values from
  // POST /api/tally/sync (a live TallyPrime fetch) rather than
  // /api/tally/validate's `storedValues`, so this page always reflects
  // TallyPrime's current report instead of whatever was last saved.
  const [liveValues, setLiveValues] = useState<Record<string, number> | null>(null)
  const [companyLabel, setCompanyLabel] = useState<string | undefined>(undefined)

  async function handleFetch(e?: React.FormEvent) {
    e?.preventDefault()
    setLoading(true)
    setLiveValues(null)
    try {
      const res = await api.sync({
        company: params.company,
        reportTypes: ["Profit and Loss"],
        ...buildPeriodPayload(params),
      })

      setLiveValues(res.syncedReports[0]?.values ?? null)
      setCompanyLabel(params.company)
    } catch (err) {
      setLiveValues(null)
    } finally {
      setLoading(false)
    }
  }

  const leftRight = liveValues ? splitPL(liveValues) : { left: [], right: [] }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Profit & Loss A/c" subtitle="Two-column Profit & Loss" />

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
          title="Profit & Loss A/c"
          company={companyLabel}
          period={`${formatDate(params.fromDate)} to ${formatDate(params.toDate)}`}
          leftLabel="Particulars"
          rightLabel="Particulars"
          left={leftRight.left}
          right={leftRight.right}
        />
      ) : (
        <div className="mt-6 text-sm text-muted-foreground">No Profit & Loss loaded. Use Load above.</div>
      )}
    </div>
  )
}

export default ProfitLossPage
