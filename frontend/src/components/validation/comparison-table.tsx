import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import type { ReportValues, ValidationDifference } from "@/lib/types"

/** Builds one row per account across stored + tally values, marking mismatches. */
export function ComparisonTable({
  storedValues,
  tallyValues,
  differences,
}: {
  storedValues: ReportValues
  tallyValues: ReportValues
  differences: ValidationDifference[]
}) {
  const diffKeys = new Set(differences.map((d) => d.key))
  const keys = Array.from(
    new Set([...Object.keys(storedValues), ...Object.keys(tallyValues)]),
  )

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-left text-muted-foreground">
            <th className="px-4 py-3 font-medium">Financial Account</th>
            <th className="px-4 py-3 text-right font-medium">Stored Value</th>
            <th className="px-4 py-3 text-right font-medium">Tally Value</th>
            <th className="px-4 py-3 text-right font-medium">Difference</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((key, i) => {
            const stored = storedValues[key]
            const tally = tallyValues[key]
            const mismatch = diffKeys.has(key)
            const diff =
              stored !== undefined && tally !== undefined
                ? Number(tally) - Number(stored)
                : null

            return (
              <tr
                key={key}
                className={`border-b border-border/60 last:border-b-0 ${
                  mismatch
                    ? "bg-destructive/10"
                    : i % 2 === 1
                      ? "bg-secondary/15"
                      : ""
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  <span className="flex items-center gap-2">
                    {mismatch && (
                      <span
                        className="size-1.5 rounded-full bg-destructive"
                        aria-hidden="true"
                      />
                    )}
                    {key}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-mono tabular text-foreground">
                  {stored === undefined ? (
                    <span className="text-muted-foreground">missing</span>
                  ) : (
                    formatCurrency(stored)
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular text-foreground">
                  {tally === undefined ? (
                    <span className="text-muted-foreground">missing</span>
                  ) : (
                    formatCurrency(tally)
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {mismatch ? (
                    <Badge variant="destructive">
                      {diff === null ? "mismatch" : formatCurrency(diff)}
                    </Badge>
                  ) : (
                    <span className="font-mono tabular text-success">0.00</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
