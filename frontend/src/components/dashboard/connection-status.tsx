import { Wifi, WifiOff, Loader2 } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useHealth } from "@/lib/hooks"
import { API_BASE_URL } from "@/lib/api"
import { cn } from "@/lib/utils"

export function ConnectionStatus() {
  const { data, error, isLoading } = useHealth()
  const connected = !error && !!data

  return (
    <Card
      className={cn(
        "flex items-center justify-between gap-4 p-5",
        connected ? "border-success/30" : error ? "border-destructive/30" : undefined,
      )}
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex size-11 items-center justify-center rounded-lg [&_svg]:size-5",
            isLoading && "bg-secondary text-muted-foreground",
            connected && "bg-success/15 text-success",
            error && "bg-destructive/15 text-destructive",
          )}
        >
          {isLoading ? (
            <Loader2 className="animate-spin" />
          ) : connected ? (
            <Wifi />
          ) : (
            <WifiOff />
          )}
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">
            {isLoading
              ? "Checking backend…"
              : connected
                ? "TallyPrime API Connected"
                : "Backend Unreachable"}
          </p>
          <p className="mt-0.5 font-mono text-xs text-muted-foreground">{API_BASE_URL}</p>
        </div>
      </div>

      <div className="text-right">
        {connected ? (
          <Badge variant="success">
            <span className="size-1.5 rounded-full bg-success" />
            Online
          </Badge>
        ) : error ? (
          <Badge variant="destructive">
            <span className="size-1.5 rounded-full bg-destructive" />
            Offline
          </Badge>
        ) : (
          <Badge variant="outline">Connecting…</Badge>
        )}
        {connected && data && (
          <p className="mt-1.5 text-xs text-muted-foreground tabular">
            Uptime {Math.floor(data.data.uptime)}s
          </p>
        )}
      </div>
    </Card>
  )
}
