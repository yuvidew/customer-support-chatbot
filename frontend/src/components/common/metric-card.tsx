import type { LucideIcon } from "lucide-react"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "neutral",
}: {
  label: string
  value: string
  detail: string
  icon: LucideIcon
  tone?: "neutral" | "good" | "warn"
}) {
  return (
    <Card
      size="sm"
      className={cn(
        "rounded-lg border-0 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md",
        tone === "good" && "ring-emerald-500/20",
        tone === "warn" && "ring-amber-500/25"
      )}
    >
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardDescription>{label}</CardDescription>
            <CardTitle className="text-2xl">{value}</CardTitle>
          </div>
          <div
            className={cn(
              "flex size-9 items-center justify-center rounded-lg border",
              tone === "good" &&
                "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
              tone === "warn" &&
                "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300",
              tone === "neutral" && "bg-muted text-muted-foreground"
            )}
          >
            <Icon className="size-4" />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </CardHeader>
    </Card>
  )
}
