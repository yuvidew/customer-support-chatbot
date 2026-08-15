import { RefreshCw, TicketCheck } from "lucide-react"

import { DetailBlock } from "@/components/common/detail-block"
import { EmptyState } from "@/components/common/empty-state"
import { ErrorNotice } from "@/components/common/error-notice"
import { TableSkeleton } from "@/components/common/table-skeleton"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Ticket } from "@/types/api"
import {
  formatDate,
  formatScore,
  getErrorMessage,
  statusVariant,
} from "@/utils/support"

type TicketsViewProps = {
  tickets: Ticket[]
  selectedTicket?: Ticket
  selectedTicketId: string | null
  isLoading: boolean
  error: unknown
  onSelectTicket: (ticketId: string) => void
  onRefresh: () => void
}

export function TicketsView({
  tickets,
  selectedTicket,
  selectedTicketId,
  isLoading,
  error,
  onSelectTicket,
  onRefresh,
}: TicketsViewProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Card className="rounded-lg border-0 shadow-sm">
        <CardHeader className="border-b">
          <CardTitle>Tickets</CardTitle>
          <CardDescription>{tickets.length} escalations found</CardDescription>
          <CardAction>
            <Button onClick={onRefresh} size="sm" type="button" variant="outline">
              <RefreshCw className="size-4" />
              Refresh
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="p-0">
          {error ? (
            <div className="p-4">
              <ErrorNotice message={getErrorMessage(error)} />
            </div>
          ) : isLoading ? (
            <TableSkeleton />
          ) : tickets.length === 0 ? (
            <div className="p-4">
              <EmptyState
                description="Escalated chats will create support tickets here."
                icon={TicketCheck}
                title="No tickets"
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Created</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Question</TableHead>
                  <TableHead>Confidence</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map((ticket) => (
                  <TableRow
                    className="cursor-pointer"
                    data-state={
                      selectedTicketId === ticket.id ? "selected" : undefined
                    }
                    key={ticket.id}
                    onClick={() => onSelectTicket(ticket.id)}
                  >
                    <TableCell>{formatDate(ticket.created_at)}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(ticket.status)}>
                        {ticket.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {ticket.user_id ?? "n/a"}
                    </TableCell>
                    <TableCell className="max-w-[360px] truncate">
                      {ticket.user_query}
                    </TableCell>
                    <TableCell>{formatScore(ticket.confidence)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <TicketDetails ticket={selectedTicket} />
    </div>
  )
}

function TicketDetails({ ticket }: { ticket?: Ticket }) {
  return (
    <Card className="rounded-lg border-0 shadow-sm">
      <CardHeader>
        <CardTitle>Ticket detail</CardTitle>
        <CardDescription>
          {ticket ? formatDate(ticket.created_at) : "No ticket selected"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!ticket ? (
          <EmptyState
            description="Select a ticket row to inspect the escalation."
            icon={TicketCheck}
            title="No ticket selected"
          />
        ) : (
          <div className="grid gap-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge variant={statusVariant(ticket.status)}>{ticket.status}</Badge>
              <Badge variant="outline">{ticket.priority}</Badge>
            </div>
            <DetailBlock label="Ticket ID" mono value={ticket.id} />
            <DetailBlock
              label="Conversation"
              mono
              value={ticket.conversation_id}
            />
            <DetailBlock label="User" mono value={ticket.user_id} />
            <DetailBlock label="Question" value={ticket.user_query} />
            <DetailBlock label="Answer" value={ticket.answer} />
            <DetailBlock label="Reason" value={ticket.reason} />
            <DetailBlock
              label="Confidence"
              value={formatScore(ticket.confidence)}
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
