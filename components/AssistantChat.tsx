'use client'

import { useEffect, useRef, useState } from 'react'
import { api } from '@/lib/api'

type ChatMessage = {
  id: string
  role: 'user' | 'assistant' | 'error'
  content: string
}

const SUGGESTIONS = [
  'What is my Cash balance?',
  'How many transactions have I recorded?',
  'Is my ledger balanced right now?',
]

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export default function AssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  async function sendQuestion(question: string) {
    const trimmed = question.trim()
    if (!trimmed || sending) return

    setMessages((prev) => [...prev, { id: newId(), role: 'user', content: trimmed }])
    setInput('')
    setSending(true)

    try {
      const { answer } = await api.assistantQuery(trimmed)
      setMessages((prev) => [...prev, { id: newId(), role: 'assistant', content: answer }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: newId(),
          role: 'error',
          content: err instanceof Error ? err.message : 'The assistant could not answer that.',
        },
      ])
    } finally {
      setSending(false)
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    sendQuestion(input)
  }

  return (
    <section className="flex h-full flex-col rounded-lg border border-line bg-carbon/55 p-4 shadow-2xl shadow-black/20 backdrop-blur">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-chalk/62">
          Ask the ledger
        </h2>
        <span className="rounded-full border border-line bg-graphite/60 px-2.5 py-1 text-xs text-chalk/45">
          Read-only
        </span>
      </div>

      <div
        ref={scrollRef}
        className="mb-3 flex max-h-96 min-h-[14rem] flex-1 flex-col gap-3 overflow-y-auto pr-1"
      >
        {messages.length === 0 && (
          <div className="flex flex-1 flex-col items-start justify-center gap-3 text-sm text-chalk/50">
            <p>Ask a question about your accounts or transactions in plain language.</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendQuestion(s)}
                  className="rounded-full border border-line bg-graphite/50 px-3 py-1.5 text-xs text-chalk/70 transition hover:border-accent/40 hover:text-chalk"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] rounded-lg px-3 py-2 text-sm leading-6 ${
              m.role === 'user'
                ? 'ml-auto bg-accent text-carbon'
                : m.role === 'error'
                  ? 'border border-debit/40 bg-debit/10 text-debit'
                  : 'border border-line bg-graphite/55 text-chalk/85'
            }`}
          >
            {m.content}
          </div>
        ))}

        {sending && (
          <div className="flex w-fit items-center gap-1.5 rounded-lg border border-line bg-graphite/55 px-3 py-2">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-chalk/50" />
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-chalk/50 [animation-delay:0.15s]" />
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-chalk/50 [animation-delay:0.3s]" />
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. What's my Cash balance?"
          disabled={sending}
          className="flex-1 rounded-lg border border-line bg-graphite/45 px-3 py-2 text-sm text-chalk placeholder:text-chalk/35 focus:border-accent/50 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-carbon transition hover:bg-chalk disabled:cursor-not-allowed disabled:opacity-40"
        >
          Ask
        </button>
      </form>
    </section>
  )
}
