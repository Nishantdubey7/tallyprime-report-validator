import { LayoutDashboard, RefreshCw, ShieldCheck, Database, ScrollText } from "lucide-react"
import { cn } from "@/lib/utils"
import type { NavKey } from "@/lib/constants"

const NAV: { key: NavKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "sync", label: "Sync Reports", icon: RefreshCw },
  { key: "validation", label: "Validation", icon: ShieldCheck },
  { key: "stored", label: "Stored Reports", icon: Database },
]

export function Sidebar({
  active,
  onNavigate,
}: {
  active: NavKey
  onNavigate: (key: NavKey) => void
}) {
  return (
    <aside className="flex w-full flex-col gap-6 border-b border-border bg-card px-4 py-5 md:h-screen md:w-64 md:border-b-0 md:border-r md:px-5 md:py-6">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <ScrollText className="size-5" />
        </div>
        <div className="leading-tight">
          <h1 className="text-sm font-bold text-foreground">TallyPrime</h1>
          <p className="text-xs text-muted-foreground">Report Validator</p>
        </div>
      </div>

      <nav className="flex gap-1 md:flex-col" aria-label="Primary">
        {NAV.map(({ key, label, icon: Icon }) => {
          const isActive = active === key
          return (
            <button
              key={key}
              onClick={() => onNavigate(key)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-1 items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors md:flex-none",
                isActive
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          )
        })}
      </nav>

      <div className="mt-auto hidden rounded-md border border-border bg-secondary/30 p-3 md:block">
        <p className="text-xs font-medium text-foreground">Extract • Store • Validate</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Sync P&amp;L and Balance Sheet data, then validate stored SQLite values against a
          fresh TallyPrime response.
        </p>
      </div>
    </aside>
  )
}
