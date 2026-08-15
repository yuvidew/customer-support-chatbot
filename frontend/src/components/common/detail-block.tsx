import { cn } from "@/lib/utils"

export function DetailBlock({
  label,
  value,
  mono,
}: {
  label: string
  value?: string | null
  mono?: boolean
}) {
  return (
    <div className="grid gap-1">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          "min-h-5 whitespace-pre-wrap break-words",
          mono && "font-mono text-xs"
        )}
      >
        {value || "n/a"}
      </span>
    </div>
  )
}
