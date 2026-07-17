'use client'

import { useState } from 'react'
import { api, AuthUser } from '@/lib/api'

type Props = {
  onAuthenticated: (user: AuthUser) => void
}

export default function AuthPanel({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const result =
        mode === 'login'
          ? await api.login(email.trim(), password)
          : await api.register(email.trim(), password)
      onAuthenticated(result.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-5rem)] items-center justify-center py-8">
      <section className="w-full max-w-md rounded-lg border border-line bg-carbon/75 p-5 shadow-2xl shadow-black/25 backdrop-blur">
        <div className="mb-6">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-accent">
            Secure access
          </p>
          <h1 className="text-3xl font-semibold text-chalk">AI-Ledger</h1>
          <p className="mt-2 text-sm leading-6 text-chalk/58">
            Sign in to view accounts, record transactions .
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-lg border border-line bg-graphite/45 p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-md px-3 py-2 text-sm font-medium transition ${
              mode === 'login'
                ? 'bg-accent text-carbon'
                : 'text-chalk/58 hover:bg-chalk/[0.04] hover:text-chalk'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-md px-3 py-2 text-sm font-medium transition ${
              mode === 'register'
                ? 'bg-accent text-carbon'
                : 'text-chalk/58 hover:bg-chalk/[0.04] hover:text-chalk'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-chalk/50">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-black placeholder:text-black/40 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-[0.16em] text-chalk/50">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-black placeholder:text-black/40 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              placeholder={mode === 'login' ? 'Your password' : 'At least 8 characters'}
            />
          </div>

          {error && (
            <p className="rounded-md border border-debit/30 bg-debit/10 px-3 py-2 text-sm text-debit">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-carbon transition hover:bg-chalk disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>
      </section>
    </main>
  )
}
