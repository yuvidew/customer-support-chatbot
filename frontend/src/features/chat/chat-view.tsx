import {
  AlertCircle,
  Bot,
  ChevronDown,
  Loader2,
  LockKeyhole,
  MessageCircle,
  Paperclip,
  RefreshCw,
  Send,
  ShieldAlert,
  Smile,
} from "lucide-react"
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import ReactMarkdown from "react-markdown"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { getHealth, sendChatMessage } from "@/services/api/customer-support"
import type { ChatHistoryItem, ChatResponse } from "@/types/api"
import { createId, getErrorMessage } from "@/utils/support"

type ChatWidgetMessage = {
  id: string
  role: "assistant" | "user"
  content: string
  createdAt: Date
  metadata?: ChatResponse
  failed?: boolean
}

const starterMessages: ChatWidgetMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content: "Hi. I am your support assistant. How can I help today?",
    createdAt: new Date(),
  },
]

function formatMessageTime(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

function MarkdownMessage({
  content,
  isUserMessage,
}: {
  content: string
  isUserMessage: boolean
}) {
  return (
    <ReactMarkdown
      components={{
        a: ({ ...props }) => (
          <a
            className={cn(
              "font-medium underline underline-offset-2",
              isUserMessage ? "text-white" : "text-[#5030c9]"
            )}
            rel="noreferrer"
            target="_blank"
            {...props}
          />
        ),
        code: ({ ...props }) => (
          <code
            className={cn(
              "rounded px-1 py-0.5 text-[0.92em]",
              isUserMessage
                ? "bg-white/15 text-white"
                : "bg-slate-100 text-slate-900"
            )}
            {...props}
          />
        ),
        li: ({ ...props }) => <li className="pl-1" {...props} />,
        ol: ({ ...props }) => (
          <ol className="my-2 list-decimal space-y-1 pl-5" {...props} />
        ),
        p: ({ ...props }) => <p className="my-2 first:mt-0 last:mb-0" {...props} />,
        strong: ({ ...props }) => (
          <strong className="font-semibold" {...props} />
        ),
        ul: ({ ...props }) => (
          <ul className="my-2 list-disc space-y-1 pl-5" {...props} />
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  )
}

export function ChatView() {
  const [isOpen, setIsOpen] = useState(false)
  const [message, setMessage] = useState("")
  const [userId, setUserId] = useState(() => createId("user"))
  const [conversationId, setConversationId] = useState(() => createId("conv"))
  const [messages, setMessages] = useState<ChatWidgetMessage[]>(starterMessages)
  const [chatError, setChatError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: getHealth,
    refetchInterval: 30_000,
  })

  const chatMutation = useMutation({
    mutationFn: sendChatMessage,
  })

  const canSend = useMemo(
    () => message.trim().length > 0 && !chatMutation.isPending,
    [chatMutation.isPending, message]
  )

  const chatHistory = useMemo<ChatHistoryItem[]>(
    () =>
      messages
        .filter((chatMessage) => !chatMessage.failed)
        .map((chatMessage) => ({
          role: chatMessage.role,
          content: chatMessage.content,
        })),
    [messages]
  )

  const isBackendOnline = healthQuery.data?.status === "ok"
  const statusClassName = healthQuery.isLoading
    ? "bg-amber-300 shadow-[0_0_0_3px_rgba(252,211,77,0.25)]"
    : isBackendOnline
      ? "bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.25)]"
      : "bg-rose-400 shadow-[0_0_0_3px_rgba(251,113,133,0.25)]"

  const lastResponseMetadata = [...messages]
    .reverse()
    .find((chatMessage) => chatMessage.metadata)?.metadata

  const showEscalationNotice = Boolean(lastResponseMetadata?.should_escalate)

  function resetConversation() {
    setUserId(createId("user"))
    setConversationId(createId("conv"))
    setMessages(starterMessages)
    setChatError(null)
    setMessage("")
  }

  function appendAssistantMessage(response: ChatResponse) {
    setMessages((currentMessages) => [
      ...currentMessages,
      {
        id: createId("msg"),
        role: "assistant",
        content: response.answer ?? "No answer returned.",
        createdAt: new Date(),
        metadata: response,
      },
    ])
  }

  function appendFailedMessage(error: unknown) {
    const errorMessage = getErrorMessage(error)

    setChatError(errorMessage)
  }

  function appendUserMessage(content: string) {
    setMessages((currentMessages) => [
      ...currentMessages,
      {
        id: createId("msg"),
        role: "user",
        content,
        createdAt: new Date(),
      },
    ])
  }

  async function submitMessage(cleanMessage: string) {
    const response = await chatMutation.mutateAsync({
      user_id: userId,
      conversation_id: conversationId,
      message: cleanMessage,
      chat_history: chatHistory,
    })

    appendAssistantMessage(response)
  }

  const typingLabel = isBackendOnline
    ? "Assistant is typing"
    : "Trying to reach support"

  const inputPlaceholder = "Enter your message..."

  const isInputDisabled = chatMutation.isPending

  const sendDisabled = !canSend || isInputDisabled

  const footerNote = lastResponseMetadata?.ticket_id
    ? `Ticket ${lastResponseMetadata.ticket_id}`
    : showEscalationNotice
      ? "Escalated to support"
      : "Secure support chat"

  const footerIcon = showEscalationNotice ? ShieldAlert : LockKeyhole

  const FooterIcon = footerIcon

  const shouldShowTyping = chatMutation.isPending

  const openButtonLabel = isOpen ? "Chat open" : "Open chat"

  const openButtonTitle = isOpen ? "Chat open" : "Open chat"

  const onlineText = healthQuery.isLoading
    ? "Checking connection"
    : isBackendOnline
      ? "We are online"
      : "Support is offline"

  const inputValue = message

  const messageCountLabel =
    messages.length === 1 ? "1 message" : `${messages.length} messages`

  const conversationLabel = conversationId.replace(/^conv_/, "")

  const canReset = messages.length > starterMessages.length || message.length > 0

  const resetButtonLabel = canReset
    ? "Start new conversation"
    : "Conversation is new"

  const resetButtonTitle = canReset
    ? "Start new conversation"
    : "Conversation is new"

  const resetButtonClassName = cn(
    "size-9 rounded-full text-white hover:bg-white/15 hover:text-white",
    !canReset && "opacity-60"
  )

  useEffect(() => {
    if (!isOpen) {
      return
    }

    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    })
  }, [isOpen, messages, shouldShowTyping])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleanMessage = message.trim()
    if (!cleanMessage || sendDisabled) {
      return
    }

    setChatError(null)
    setMessage("")
    appendUserMessage(cleanMessage)
    void submitMessage(cleanMessage).catch(appendFailedMessage)
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      <section
        aria-hidden={!isOpen}
        className={cn(
          "absolute bottom-0 right-0 flex h-[calc(100svh-2rem)] max-h-[620px] w-[calc(100vw-2rem)] max-w-[390px] origin-bottom-right flex-col overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-black/10 transition duration-300 ease-out sm:h-[620px]",
          isOpen
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-5 scale-95 opacity-0"
        )}
      >
        <header className="relative overflow-hidden bg-gradient-to-br from-[#5b35d5] via-[#6b43e6] to-[#22b8f0] px-5 pb-10 pt-5 text-white">
          <div className="pointer-events-none absolute -bottom-7 -left-[10%] h-12 w-[120%] rounded-[50%] bg-white" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-[#6b43e6] shadow-sm">
                <Bot className="size-7" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold leading-6">
                  Chat with us
                </h1>
                <div className="mt-2 flex items-center gap-2 text-sm text-white/90">
                  <span className={cn("size-2.5 rounded-full", statusClassName)} />
                  {onlineText}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                aria-label={resetButtonLabel}
                className={resetButtonClassName}
                disabled={!canReset}
                onClick={resetConversation}
                size="icon"
                title={resetButtonTitle}
                type="button"
                variant="ghost"
              >
                <RefreshCw className="size-4" />
              </Button>
              <Button
                aria-label="Minimize chat"
                className="size-9 rounded-full text-white hover:bg-white/15 hover:text-white"
                onClick={() => setIsOpen(false)}
                size="icon"
                title="Minimize chat"
                type="button"
                variant="ghost"
              >
                <ChevronDown className="size-5" />
              </Button>
            </div>
          </div>
        </header>

        <ScrollArea className="h-full min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-scrollbar]]:w-2 [&_[data-slot=scroll-area-scrollbar]]:border-l-0 [&_[data-slot=scroll-area-thumb]]:bg-[#6b43e6]/45">
          <div className="flex flex-col gap-4 px-4 py-5">
            {messages.map((chatMessage) => (
              <div
                className={cn(
                  "flex",
                  chatMessage.role === "user" ? "justify-end" : "justify-start"
                )}
                key={chatMessage.id}
              >
                <div
                  className={cn(
                        "max-w-[82%] rounded-lg px-4 py-3 text-sm leading-relaxed shadow-sm",
                        chatMessage.role === "user"
                          ? "bg-[#6b43e6] text-white"
                          : chatMessage.failed
                            ? "border border-rose-200 bg-rose-50 text-rose-700"
                            : "border border-slate-200 bg-white text-slate-800"
                      )}
                    >
                      <div className="break-words">
                        <MarkdownMessage
                          content={chatMessage.content}
                          isUserMessage={chatMessage.role === "user"}
                        />
                      </div>
                  <p
                    className={cn(
                      "mt-2 text-[11px]",
                      chatMessage.role === "user"
                        ? "text-white/70"
                        : "text-slate-400"
                    )}
                  >
                    {formatMessageTime(chatMessage.createdAt)}
                  </p>
                  </div>
                </div>
              ))}

            {shouldShowTyping && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                  <span>{typingLabel}</span>
                  <span className="flex gap-1">
                    <span className="size-1.5 animate-bounce rounded-full bg-sky-400 [animation-delay:-0.2s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-sky-400 [animation-delay:-0.1s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-sky-400" />
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {(showEscalationNotice || chatError) && (
          <div className="border-t border-slate-100 bg-white px-4 py-3">
            <div
              className={cn(
                "flex items-start gap-2 rounded-lg px-3 py-2 text-sm",
                chatError
                  ? "bg-rose-50 text-rose-700"
                  : "bg-amber-50 text-amber-800"
              )}
            >
              {chatError ? (
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
              ) : (
                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
              )}
              <span>
                {chatError ??
                  lastResponseMetadata?.escalation_reason ??
                  "This conversation was escalated to support."}
              </span>
            </div>
          </div>
        )}

        <form
          className="border-t border-slate-100 bg-white px-4 pb-4 pt-3"
          onSubmit={handleSubmit}
        >
          <label className="sr-only" htmlFor="chat-preview-message">
            Enter your message
          </label>
          <div className="flex items-end gap-2">
            <div className="flex min-h-12 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 focus-within:border-[#6b43e6] focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-100">
              <Button
                aria-label="Add emoji"
                className="size-8 shrink-0 rounded-full text-slate-400 hover:bg-slate-100"
                size="icon-sm"
                title="Add emoji"
                type="button"
                variant="ghost"
              >
                <Smile className="size-4" />
              </Button>
              <input
                disabled={isInputDisabled}
                className="min-w-0 flex-1 bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                id="chat-preview-message"
                onChange={(event) => setMessage(event.target.value)}
                placeholder={inputPlaceholder}
                value={inputValue}
              />
              <Button
                aria-label="Attach file"
                className="size-8 shrink-0 rounded-full text-slate-400 hover:bg-slate-100"
                size="icon-sm"
                title="Attach file"
                type="button"
                variant="ghost"
              >
                <Paperclip className="size-4" />
              </Button>
            </div>
            <Button
              aria-label="Send message"
              className="size-12 shrink-0 rounded-full bg-[#6b43e6] text-white shadow-lg shadow-violet-500/25 hover:bg-[#5532c6]"
              disabled={sendDisabled}
              size="icon-lg"
              title="Send message"
              type="submit"
            >
              {chatMutation.isPending ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <Send className="size-5" />
              )}
            </Button>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-[11px] text-slate-400">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <FooterIcon className="size-3.5 shrink-0" />
              <span className="truncate">{footerNote}</span>
            </span>
            <span className="shrink-0" title={conversationId}>
              {messageCountLabel} - {conversationLabel}
            </span>
          </div>
        </form>
      </section>

      <Button
        aria-expanded={isOpen}
        aria-label={openButtonLabel}
        className={cn(
          "relative size-16 rounded-full bg-[#6b43e6] text-white shadow-xl shadow-violet-700/30 transition duration-300 hover:bg-[#5532c6]",
          isOpen
            ? "pointer-events-none translate-y-2 scale-75 opacity-0"
            : "translate-y-0 scale-100 opacity-100"
        )}
        onClick={() => setIsOpen(true)}
        size="icon-lg"
        title={openButtonTitle}
        type="button"
      >
        <MessageCircle className="size-7" />
      </Button>
    </div>
  )
}
