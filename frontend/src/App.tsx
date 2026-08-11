import { useState } from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { ToastProvider } from "@/components/ui/toast"
import { DashboardPage } from "@/pages/dashboard-page"
import { SyncPage } from "@/pages/sync-page"
import { ValidationPage } from "@/pages/validation-page"
import { StoredPage } from "@/pages/stored-page"
import BalanceSheetPage from "@/pages/balance-sheet-page"
import ProfitLossPage from "@/pages/profit-loss-page"
import type { NavKey } from "@/lib/constants"

export default function App() {
  const [active, setActive] = useState<NavKey>("dashboard")

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col md:flex-row">
        <Sidebar active={active} onNavigate={setActive} />
        <main className="flex-1 overflow-x-hidden">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
            <div className="mb-6 md:hidden">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Extract • Store • Validate
              </p>
            </div>
            {active === "dashboard" && <DashboardPage onNavigate={setActive} />}
            {active === "sync" && <SyncPage />}
            {active === "validation" && <ValidationPage />}
            {active === "stored" && <StoredPage onNavigate={setActive} />}
            {active === "bs" && <BalanceSheetPage />}
            {active === "pl" && <ProfitLossPage />}
          </div>
        </main>
      </div>
    </ToastProvider>
  )
}
