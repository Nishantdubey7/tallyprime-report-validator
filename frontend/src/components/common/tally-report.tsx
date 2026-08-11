import React from "react"
import { formatCurrency } from "@/lib/utils"

export function TwoColumnReport({
  title,
  company,
  period,
  left,
  right,
  leftLabel = "Particulars",
  rightLabel = "Particulars",
}: {
  title: string
  company?: string
  period?: string
  left: { name: string; value: number | null | undefined; highlight?: boolean }[]
  right: { name: string; value: number | null | undefined; highlight?: boolean }[]
  leftLabel?: string
  rightLabel?: string
}) {
  // Sum the same magnitude that is rendered per row (see the Math.abs calls
  // in the table cells below) rather than summing signed raw values and
  // taking the absolute value of the sum — those differ whenever a column
  // mixes signs, which happens on the Profit & Loss expenditure side (e.g.
  // Opening Stock arrives positive while Purchase Accounts arrives
  // negative in Tally's raw XML), and would otherwise produce a footer
  // total that doesn't match the sum of the visible rows above it.
  const leftTotal = left.reduce((s, r) => s + Math.abs(Number(r.value) || 0), 0)
  const rightTotal = right.reduce((s, r) => s + Math.abs(Number(r.value) || 0), 0)

  return (
    <div className="w-full">
      <div className="tally-header px-3 py-2">
        <div className="text-center">
          <div className="text-sm font-semibold">{title}</div>
          <div className="text-xs mt-1 font-medium">{company}</div>
          <div className="text-xs mt-0.5 text-muted-foreground">{period}</div>
        </div>
      </div>

      <div className="tally-two-column mt-3 tally-report">
        <div>
          <table className="w-full text-sm tally-compact">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-left text-muted-foreground">
                <th className="font-medium">{leftLabel}</th>
                <th className="text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {left.map((r, i) => (
                <tr key={r.name + i} className={`${r.highlight ? "tally-highlight font-semibold" : ""}`}>
                  <td className="font-medium text-foreground">{r.name}</td>
                  <td className="text-right font-mono tabular">{formatCurrency(r.value == null ? null : Math.abs(Number(r.value)))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border">
                <td className="font-semibold">Total</td>
                <td className="text-right font-mono font-semibold tabular">{formatCurrency(leftTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div>
          <table className="w-full text-sm tally-compact">
            <thead>
              <tr className="border-b border-border bg-secondary/40 text-left text-muted-foreground">
                <th className="font-medium">{rightLabel}</th>
                <th className="text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {right.map((r, i) => (
                <tr key={r.name + i} className={`${r.highlight ? "tally-highlight font-semibold" : ""}`}>
                  <td className="font-medium text-foreground">{r.name}</td>
                  <td className="text-right font-mono tabular">{formatCurrency(r.value == null ? null : Math.abs(Number(r.value)))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border">
                <td className="font-semibold">Total</td>
                <td className="text-right font-mono font-semibold tabular">{formatCurrency(rightTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}

export function SingleColumnReport({
  title,
  company,
  period,
  rows,
  columns,
}: {
  title: string
  company?: string
  period?: string
  rows: { [col: string]: string | number | null }[]
  columns: { key: string; label: string; align?: "left" | "right" }[]
}) {
  return (
    <div>
      <div className="tally-header px-3 py-2">
        <div className="text-center">
          <div className="text-sm font-semibold">{title}</div>
          <div className="text-xs mt-1 font-medium">{company}</div>
          <div className="text-xs mt-0.5 text-muted-foreground">{period}</div>
        </div>
      </div>

      <div className="mt-3 tally-report">
        <table className="w-full text-sm tally-compact">
          <thead>
            <tr className="border-b border-border bg-secondary/40 text-left text-muted-foreground">
              {columns.map((c) => (
                <th key={c.key} className={c.align === "right" ? "text-right" : ""}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className={`${i % 2 === 1 ? "bg-secondary/10" : ""}`}>
                {columns.map((c) => (
                  <td key={c.key} className={c.align === "right" ? "text-right font-mono tabular" : ""}>
                    {r[c.key] == null ? "—" : String(r[c.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default TwoColumnReport
