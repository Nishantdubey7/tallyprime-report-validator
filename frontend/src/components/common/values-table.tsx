import type { ReportValues } from "@/lib/types"
import { formatCurrency } from "@/lib/utils"

/** A readable two-column table of extracted financial account values. */
export function ValuesTable({ values }: { values: ReportValues }) {
  const entries = Object.entries(values)
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-left">
            <th className="px-4 py-2.5 font-medium text-muted-foreground">
              Financial Account
            </th>
            <th className="px-4 py-2.5 text-right font-medium text-muted-foreground">
              Value
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([name, value], i) => (
            <tr
              key={name}
              className={i % 2 === 1 ? "bg-secondary/20" : undefined}
            >
              <td className="px-4 py-2.5 text-foreground">{name}</td>
              <td className="px-4 py-2.5 text-right font-mono tabular text-foreground">
                {formatCurrency(value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
