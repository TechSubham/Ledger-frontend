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
      const result = mode === 'login'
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
    <main className="auth-home">
      <section className="auth-story">
        <div className="story-topline"><span className="story-lock" aria-hidden="true">✳</span><span>CALM, CLEAR MONEY</span></div>
        <div className="story-copy">
          <p className="section-kicker">A BETTER VIEW OF YOUR MONEY</p>
          <h1>Every number has a place.</h1>
          <p>Bring your accounts and transactions together in one thoughtful ledger. Know what moved, where it went, and that every entry adds up.</p>
        </div>
        <div className="story-preview" aria-label="Example ledger summary">
          <div className="preview-header"><span>SAMPLE LEDGER</span><span className="preview-live"><i /> IN BALANCE</span></div>
          <div className="preview-total"><span>Account overview</span><strong>₹ 84,250.00</strong></div>
          <div className="preview-rule"><span>Cash</span><b>₹ 12,450.00</b></div>
          <div className="preview-rule"><span>Bank</span><b>₹ 71,800.00</b></div>
          <div className="preview-bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
        </div>
        <div className="story-points"><span><b>01</b> Double-entry clarity</span><span><b>02</b> A complete activity trail</span></div>
      </section>

      <section className="auth-card">
        <div className="auth-card-heading">
          <p className="section-kicker">YOUR PRIVATE LEDGER</p>
          <h2>{mode === 'login' ? 'Welcome back.' : 'Start your ledger.'}</h2>
          <p>{mode === 'login' ? 'Sign in to pick up where you left off.' : 'Create an account to organize your finances.'}</p>
        </div>
        <div className="auth-tabs" role="group" aria-label="Account access">
          <button type="button" aria-pressed={mode === 'login'} onClick={() => { setMode('login'); setError(null) }} className={mode === 'login' ? 'auth-tab auth-tab-active' : 'auth-tab'}>Sign in</button>
          <button type="button" aria-pressed={mode === 'register'} onClick={() => { setMode('register'); setError(null) }} className={mode === 'register' ? 'auth-tab auth-tab-active' : 'auth-tab'}>Create account</button>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="auth-email">Email address</label>
            <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com" />
          </div>
          <div className="auth-field">
            <label htmlFor="auth-password">Password</label>
            <input id="auth-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'register' ? 8 : undefined} maxLength={72} placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'} />
            {mode === 'register' && <span className="field-hint">Use at least 8 characters.</span>}
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" disabled={submitting} className="auth-submit">
            {submitting ? (mode === 'login' ? 'Signing in…' : 'Creating account…') : (mode === 'login' ? 'Sign in' : 'Create account')}<span aria-hidden="true">→</span>
          </button>
        </form>
        <p className="auth-footnote"><span aria-hidden="true">▣</span> Your ledger is private to your account.</p>
      </section>
    </main>
  )
}
