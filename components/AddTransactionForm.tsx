'use client'

import { useState } from 'react'
import { Account, Entry, generateIdempotencyKey } from '@/lib/api'

type Props = {
  accounts: Account[]
  onSubmit: (description: string, entries: Entry[], idempotencyKey: string) => Promise<void>
}

export default function AddTransactionForm({ accounts, onSubmit }: Props) {
  const [description, setDescription] = useState('')
  const [debitAccountId, setDebitAccountId] = useState<number | ''>('')
  const [creditAccountId, setCreditAccountId] = useState<number | ''>('')
  const [amount, setAmount] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // One key per "logical" transaction attempt. It's generated once
  // per form fill and deliberately NOT regenerated on every keystroke
  // or on failed submits — so if a request times out and the user
  // just clicks "Record transaction" again, the retry carries the
  // SAME key and the backend returns the original result instead of
  // creating a duplicate. A new key is only issued after a successful
  // submit (see handleSubmit) or when the form is reset, since that's
  // when a genuinely new transaction begins.
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey())

  const canSubmit =
    description.trim() !== '' &&
    debitAccountId !== '' &&
    creditAccountId !== '' &&
    debitAccountId !== creditAccountId &&
    Number(amount) > 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!canSubmit) {
      setError('Fill in a description, pick two different accounts, and enter a positive amount.')
      return
    }

    const amountCents = Math.round(Number(amount) * 100)
    const entries: Entry[] = [
      { account_id: Number(debitAccountId), type: 'debit', amount_cents: amountCents },
      { account_id: Number(creditAccountId), type: 'credit', amount_cents: amountCents },
    ]

    setSubmitting(true)
    try {
      await onSubmit(description.trim(), entries, idempotencyKey)
      setDescription('')
      setDebitAccountId('')
      setCreditAccountId('')
      setAmount('')
      // Success: this logical transaction is done. Issue a fresh key
      // so the next submission is treated as a brand-new transaction,
      // not a retry of this one.
      setIdempotencyKey(generateIdempotencyKey())
    } catch (err) {
      // Failure: keep the same key. If the user retries (e.g. the
      // request actually succeeded server-side but the response was
      // lost to a network blip), the backend will recognize the key
      // and return the original transaction instead of double-recording it.
      setError(err instanceof Error ? err.message : 'Something went wrong recording this transaction.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-line bg-graphite/45 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-chalk/50">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Grocery run"
            className="w-full rounded-md border border-line bg-carbon/90 px-3 py-2.5 text-sm text-chalk placeholder:text-chalk/30 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-debit">
            Debit account (money in)
          </label>
          <select
            value={debitAccountId}
            onChange={(e) => setDebitAccountId(e.target.value ? Number(e.target.value) : '')}
            className="w-full rounded-md border border-line bg-carbon/90 px-3 py-2.5 text-sm text-chalk transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          >
            <option value="">Select account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-credit">
            Credit account (money out)
          </label>
          <select
            value={creditAccountId}
            onChange={(e) => setCreditAccountId(e.target.value ? Number(e.target.value) : '')}
            className="w-full rounded-md border border-line bg-carbon/90 px-3 py-2.5 text-sm text-chalk transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          >
            <option value="">Select account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-chalk/50">
            Amount (₹)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="500.00"
            className="w-full rounded-md border border-line bg-carbon/90 px-3 py-2.5 font-mono text-sm text-chalk placeholder:text-chalk/30 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-md border border-debit/30 bg-debit/10 px-3 py-2 text-sm text-debit">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 w-full rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-carbon transition hover:bg-chalk disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        {submitting ? 'Recording…' : 'Record transaction'}
      </button>
    </form>
  )
}
