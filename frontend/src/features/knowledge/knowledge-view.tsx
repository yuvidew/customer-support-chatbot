import { CheckCircle2, Database, Loader2, RefreshCw, TriangleAlert } from "lucide-react"

import { ErrorNotice } from "@/components/common/error-notice"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getErrorMessage } from "@/utils/support"

type KnowledgeViewProps = {
  serviceName: string
  healthOnline: boolean
  isCheckingHealth: boolean
  healthError: unknown
  isIngesting: boolean
  ingestMessage?: string
  ingestError: unknown
  onCheckHealth: () => void
  onIngest: () => void
}

export function KnowledgeView({
  serviceName,
  healthOnline,
  isCheckingHealth,
  healthError,
  isIngesting,
  ingestMessage,
  ingestError,
  onCheckHealth,
  onIngest,
}: KnowledgeViewProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Card className="rounded-lg border-0 shadow-sm">
        <CardHeader className="border-b">
          <CardTitle>Knowledge base</CardTitle>
          <CardDescription>{serviceName}</CardDescription>
          <CardAction>
            <Button
              disabled={isCheckingHealth}
              onClick={onCheckHealth}
              size="sm"
              type="button"
              variant="outline"
            >
              {isCheckingHealth ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              Check
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border bg-background p-4">
              <div className="text-sm text-muted-foreground">Health</div>
              <div className="mt-2 flex items-center gap-2 text-lg font-semibold">
                {healthOnline ? (
                  <CheckCircle2 className="size-5 text-emerald-600" />
                ) : (
                  <TriangleAlert className="size-5 text-destructive" />
                )}
                {healthOnline ? "Online" : "Offline"}
              </div>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <div className="text-sm text-muted-foreground">Vector store</div>
              <div className="mt-2 text-lg font-semibold">ChromaDB</div>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <div className="text-sm text-muted-foreground">Document</div>
              <div className="mt-2 text-lg font-semibold">PDF</div>
            </div>
          </div>

          {healthError ? (
            <ErrorNotice message={getErrorMessage(healthError)} />
          ) : null}
          {ingestError ? (
            <ErrorNotice message={getErrorMessage(ingestError)} />
          ) : null}
          {ingestMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <span>{ingestMessage}</span>
            </div>
          )}

          <div className="rounded-lg border bg-background p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="font-medium">Run ingestion</div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Rebuilds document embeddings through the backend `/ingest`
                  route.
                </p>
              </div>
              <Button
                disabled={isIngesting}
                onClick={onIngest}
                type="button"
              >
                {isIngesting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Database className="size-4" />
                )}
                Ingest
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-lg border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Backend contract</CardTitle>
          <CardDescription>Available API routes</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm">
          {["GET /health", "POST /chat", "GET /tickets", "GET /logs", "POST /ingest"].map(
            (route) => (
              <div
                className="flex items-center justify-between rounded-lg border bg-background px-3 py-2"
                key={route}
              >
                <span className="font-mono text-xs">{route}</span>
                <Badge variant="outline">ready</Badge>
              </div>
            )
          )}
        </CardContent>
      </Card>
    </div>
  )
}
