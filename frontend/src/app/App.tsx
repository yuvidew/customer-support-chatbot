import {
  ArrowRight,
  CheckCircle2,
  Globe2,
  LockKeyhole,
  MessageCircle,
  PackageCheck,
  PlayCircle,
  ShieldCheck,
} from "lucide-react"

import supportHero from "@/assets/support-hero.png"
import { ChatView } from "@/features/chat/chat-view"

const stats = [
  {
    value: "2.4k",
    label: "Conversations handled",
  },
  {
    value: "42 sec",
    label: "Average first reply",
  },
  {
    value: "86%",
    label: "Solved in chat",
  },
  {
    value: "24/7",
    label: "Support availability",
  },
]

const trustItems = [
  {
    label: "Secure account help",
    icon: ShieldCheck,
  },
  {
    label: "Order and billing support",
    icon: PackageCheck,
  },
  {
    label: "Global response coverage",
    icon: Globe2,
  },
]

export function App() {
  return (
    <main className="min-h-svh bg-white px-4 py-6 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100svh-3rem)] w-full max-w-6xl items-center justify-center">
        <section className="w-full overflow-hidden rounded-sm ">
          <div className="px-6 py-5 sm:px-10 lg:px-14">
            <header className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-md bg-[#6b43e6] text-white">
                  <MessageCircle className="size-4" />
                </div>
                <span className="text-sm font-semibold tracking-tight text-[#2d176b]">
                  AssistFlow
                </span>
              </div>

              <nav className="hidden items-center gap-8 text-xs font-medium text-slate-500 md:flex">
                <a className="transition hover:text-[#6b43e6]" href="#about">
                  About
                </a>
                <a className="transition hover:text-[#6b43e6]" href="#support">
                  Support
                </a>
                <a className="transition hover:text-[#6b43e6]" href="#coverage">
                  Coverage
                </a>
                <a className="transition hover:text-[#6b43e6]" href="#chat">
                  Chat
                </a>
              </nav>

              <button
                className="h-9 rounded-md bg-[#6b43e6] px-5 text-xs font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-[#5532c6]"
                type="button"
              >
                Login
              </button>
            </header>

            <div className="grid gap-10 pb-10 pt-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:pb-14 lg:pt-16">
              <div>
                <p className="text-sm font-medium text-slate-500" id="about">
                  For modern customer support teams
                </p>
                <h1 className="mt-3 max-w-xl text-4xl font-bold leading-tight tracking-normal text-[#5030c9] sm:text-5xl">
                  Support customers faster, from first hello to final answer.
                </h1>
                <p className="mt-5 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
                  Give visitors a clean chat entry point, guide them to useful
                  answers, and keep every support interaction simple and calm.
                </p>

                <div className="mt-8 flex flex-wrap gap-4">
                  <button
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-[#6b43e6] px-6 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-[#5532c6]"
                    type="button"
                  >
                    Get started
                    <ArrowRight className="size-4" />
                  </button>
                  <button
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-[#6b43e6]/30 bg-white px-6 text-sm font-semibold text-[#5030c9] shadow-sm transition hover:-translate-y-0.5 hover:border-[#6b43e6] hover:bg-violet-50"
                    type="button"
                  >
                    <PlayCircle className="size-4" />
                    Watch demo
                  </button>
                </div>

                <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">
                  {trustItems.map((item) => {
                    const Icon = item.icon

                    return (
                      <div
                        className="flex items-center gap-2 rounded-md bg-violet-50 px-3 py-2 text-xs font-medium text-[#5030c9]"
                        key={item.label}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span>{item.label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-[380px]" id="support">
                <div className="absolute -left-8 top-20 hidden w-28 rounded-lg bg-white p-3 shadow-xl shadow-violet-950/10 ring-1 ring-violet-100 sm:block">
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                    <LockKeyhole className="size-3.5 text-[#6b43e6]" />
                    Secure
                  </div>
                  <div className="h-2 rounded-full bg-violet-100" />
                  <div className="mt-2 h-2 w-2/3 rounded-full bg-violet-200" />
                </div>

                <div className="absolute -right-5 top-8 z-10 rounded-lg bg-white p-4 shadow-xl shadow-violet-950/10 ring-1 ring-violet-100">
                  <p className="text-[11px] font-medium text-slate-400">
                    Response time
                  </p>
                  <p className="mt-1 text-xl font-bold text-[#5030c9]">
                    42 sec
                  </p>
                </div>

                <div className="overflow-hidden rounded-xl bg-violet-100 shadow-xl shadow-violet-950/20">
                  <img
                    alt="Customer receiving support on a phone"
                    className="h-[360px] w-full object-cover"
                    src={supportHero}
                  />
                </div>

                <div className="absolute -bottom-5 left-8 right-8 rounded-lg bg-white p-3 shadow-xl shadow-violet-950/10 ring-1 ring-violet-100">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-slate-400">
                        Chat status
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#5030c9]">
                        Customer issue resolved
                      </p>
                    </div>
                    <div className="flex size-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="size-5" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              className="grid border-t border-violet-100 py-6 sm:grid-cols-2 lg:grid-cols-4"
              id="coverage"
            >
              {stats.map((stat) => (
                <div
                  className="border-violet-100 px-2 py-3 sm:px-6 lg:border-l first:lg:border-l-0"
                  key={stat.label}
                >
                  <p className="text-2xl font-bold text-[#5030c9]">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-400">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div id="chat">
        <ChatView />
      </div>
    </main>
  )
}

export default App
