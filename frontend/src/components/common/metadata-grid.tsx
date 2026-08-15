import type { ChatResponse } from "@/types/api"
import { formatScore } from "@/utils/support"

export function MetadataGrid({ response }: { response?: ChatResponse }) {
  const items = [
    {
      label: "Confidence",
      value: formatScore(response?.confidence),
    },
    {
      label: "Cache",
      value: response?.cache_hit ? "Hit" : "Miss",
    },
    {
      label: "Cache score",
      value: formatScore(response?.cache_score),
    },
    {
      label: "Retrieval",
      value: formatScore(response?.retrieval_score, "distance"),
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((item) => (
        <div
          className="rounded-lg border bg-background px-3 py-2"
          key={item.label}
        >
          <div className="text-[11px] uppercase text-muted-foreground">
            {item.label}
          </div>
          <div className="mt-1 text-sm font-medium">{item.value}</div>
        </div>
      ))}
    </div>
  )
}
