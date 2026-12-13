'use client'

import { useEffect, useRef, useState } from 'react'
import { api, AssistantAction, AssistantHistoryItem, AssistantStatus } from '@/lib/api'

type ChatMessage = {
  id: string
  role: 'user' | 'assistant' | 'error'
  content: string
  actions?: AssistantAction[]
}

const SUGGESTIONS = [
  'What is my Cash balance?',
  'Create a Savings asset account',
  'Record ₹5000 salary into Bank',
  'Is my ledger balanced right now?',
]

function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export default function AssistantChat({ onLedgerMutated }: { onLedgerMutated?: () => Promise<void> | void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState<AssistantStatus | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      sessionStorage.removeItem('ai_ledger_groq_api_key')
      localStorage.removeItem('ai_ledger_groq_api_key')
      sessionStorage.removeItem('ai_ledger_groq_model')
    } catch {
      // Ignore storage failures in restricted browser contexts.
    }
    api.assistantStatus()
      .then(setStatus)
      .catch(() => setStatus({ configured: false, provider: 'none' }))
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  async function sendQuestion(question: string) {
    const trimmed = question.trim()
    if (!trimmed || sending) return

    const history: AssistantHistoryItem[] = messages
      .filter((message): message is ChatMessage & { role: 'user' | 'assistant' } => message.role === 'user' || message.role === 'assistant')
      .slice(-10)
      .map(({ role, content }) => ({ role, content }))

    setMessages((previous) => [...previous, { id: newId(), role: 'user', content: trimmed }])
    setInput('')
    setSending(true)
    try {
      const response = await api.assistantQuery(trimmed, history)
      setMessages((previous) => [...previous, {
        id: newId(), role: 'assistant', content: response.answer, actions: response.actions,
      }])
      if (response.mutated) await onLedgerMutated?.()
    } catch (err) {
      setMessages((previous) => [...previous, {
        id: newId(), role: 'error',
        content: err instanceof Error ? err.message : 'The assistant could not process that.',
      }])
    } finally {
      setSending(false)
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    sendQuestion(input)
  }

  return (
    <section className="flex h-full min-h-0 flex-col rounded-lg border border-line bg-carbon/55 p-4 shadow-2xl shadow-black/20 backdrop-blur">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="shrink-0 text-sm font-semibold uppercase tracking-[0.16em] text-chalk/62">AI Assistant</h2>
          <span className={`truncate rounded-full border px-2 py-0.5 text-[10px] font-medium ${status?.configured ? 'border-credit/35 bg-credit/10 text-credit' : 'border-line bg-graphite/60 text-chalk/50'}`}>
            {status === null ? 'Checking server' : status.configured ? `${status.provider} · ${status.model || 'ready'}` : 'Server AI not configured'}
          </span>
        </div>
        {messages.length > 0 && <button type="button" onClick={() => setMessages([])} className="rounded-full border border-line bg-graphite/60 px-2.5 py-1 text-xs text-chalk/55 transition hover:text-chalk">Clear</button>}
      </div>

      <div ref={scrollRef} className="assistant-messages mb-3 flex max-h-none min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <div className="flex flex-1 flex-col items-start justify-center gap-3 text-sm text-chalk/50">
            <p>{status?.configured ? 'Ask about balances or request a ledger action.' : 'Add a server AI key to the environment to enable questions and ledger actions.'}</p>
            {status?.configured && <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((suggestion) => <button key={suggestion} type="button" onClick={() => sendQuestion(suggestion)} className="rounded-full border border-line bg-graphite/50 px-3 py-1.5 text-left text-xs text-chalk/70 transition hover:border-accent/40 hover:text-chalk">{suggestion}</button>)}</div>}
          </div>
        )}

        {messages.map((message) => (
          <div key={message.id} className={`max-w-[90%] rounded-lg px-3 py-2 text-sm leading-6 ${message.role === 'user' ? 'ml-auto bg-accent text-carbon' : message.role === 'error' ? 'border border-debit/40 bg-debit/10 text-debit' : 'border border-line bg-graphite/55 text-chalk/85'}`}>
            {message.actions && message.actions.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{message.actions.map((action, index) => {
              const isWrite = action.tool === 'create_account' || action.tool === 'create_transaction'
              return <span key={`${message.id}-action-${index}`} className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${isWrite ? 'border-credit/35 bg-credit/10 text-credit' : 'border-line bg-carbon/60 text-chalk/60'}`}><span>{isWrite ? '✓' : '•'}</span>{action.summary}</span>
            })}</div>}
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
        ))}

        {sending && <div role="status" aria-label="Assistant is responding" className="flex w-fit items-center gap-1.5 rounded-lg border border-line bg-graphite/55 px-3 py-2"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-chalk/50" /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-chalk/50 [animation-delay:0.15s]" /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-chalk/50 [animation-delay:0.3s]" /></div>}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input type="text" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about your ledger…" disabled={sending || status?.configured === false} aria-label="Message the AI assistant" className="min-w-0 flex-1 rounded-lg border border-line bg-graphite/45 px-3 py-2 text-sm text-chalk placeholder:text-chalk/35 focus:border-accent/50 focus:outline-none disabled:opacity-60" />
        <button type="submit" disabled={sending || !input.trim() || status?.configured === false} className="rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-carbon transition hover:bg-chalk disabled:cursor-not-allowed disabled:opacity-40">{sending ? '…' : 'Send'}</button>
      </form>
    </section>
  )
}
