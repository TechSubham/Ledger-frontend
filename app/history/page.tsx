'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { api, AuthError, AuthUser, Transaction, formatCents } from '@/lib/api'
import AuthPanel from '@/components/AuthPanel'
import TransactionTable from '@/components/TransactionTable'
import AssistantPopup from '@/components/AssistantPopup'

export default function TransactionHistoryPage() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accounts, setAccounts] = useState<{ id: number; name: string; type: 'asset' | 'liability' | 'expense' | 'income' | 'equity' }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [refreshCounter, setRefreshCounter] = useState(0)

  useEffect(() => {
    api.me().then(setUser).catch(() => setUser(null)).finally(() => setCheckingAuth(false))
  }, [])

  useEffect(() => {
    if (!user) return
    let active = true
    setLoading(true)
    setError('')
    Promise.all([api.listAccounts(), api.listTransactions()])
      .then(([accountList, transactionList]) => {
        if (!active) return
        setAccounts(accountList)
        const accountIDs = new Set(accountList.map((account) => account.id))
        setTransactions(transactionList.filter((tx) => tx.entries.length > 0 && tx.entries.every((entry) => accountIDs.has(entry.account_id))))
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof AuthError) setUser(null)
        else setError(err instanceof Error ? err.message : 'Could not load transaction history.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [refreshCounter, user])

  const visibleTransactions = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return transactions
    return transactions.filter((tx) => {
      const accountNames = tx.entries.map((entry) => accounts.find((account) => account.id === entry.account_id)?.name ?? '').join(' ')
      return `${tx.description} ${accountNames} ${tx.id}`.toLowerCase().includes(term)
    })
  }, [accounts, query, transactions])

  if (checkingAuth) return <main className="history-loading"><div className="h-40 animate-pulse rounded-2xl border border-line bg-graphite/45" /></main>
  if (!user) return <AuthPanel onAuthenticated={setUser} />

  const totalDebits = transactions.reduce((sum, tx) => sum + tx.entries.filter((entry) => entry.type === 'debit').reduce((entrySum, entry) => entrySum + entry.amount_cents, 0), 0)

  return (
    <main className="history-page">
      <nav className="dashboard-nav" aria-label="Main navigation">
        <div className="nav-links"><Link className="nav-link" href="/">Overview</Link><Link className="nav-link nav-link-active" href="/history">History <span>{transactions.length}</span></Link></div>
        <span className="history-user">{user.email}</span>
      </nav>
      <header className="history-header">
        <div><p className="section-kicker">THE PAPER TRAIL</p><h1>Transaction history</h1><p>Search and review the entries in your ledger.</p></div>
        <Link href="/" className="history-back"><span aria-hidden="true">←</span> Back to overview</Link>
      </header>
      <section className="history-metrics" aria-label="History summary">
        <article><span>Transactions</span><strong>{transactions.length}</strong><small>Latest entries in your ledger</small></article>
        <article><span>Debit activity</span><strong>{formatCents(totalDebits)}</strong><small>Across the loaded history</small></article>
        <article><span>Accounts involved</span><strong>{accounts.length}</strong><small>Accounts available to this ledger</small></article>
      </section>
      <section className="history-table-panel">
        <div className="history-table-heading"><div><h2>All transactions</h2><p>Showing the latest {transactions.length} entries.</p></div><label className="history-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search descriptions or accounts" aria-label="Search transaction history" /></label></div>
        {error && <p className="history-error" role="alert">{error}</p>}
        {loading ? <div className="history-skeleton" aria-label="Loading transactions" /> : <TransactionTable transactions={visibleTransactions} accounts={accounts} />}
        {!loading && query && <p className="history-results">{visibleTransactions.length} result{visibleTransactions.length === 1 ? '' : 's'} for “{query}”</p>}
      </section>
      <AssistantPopup onLedgerMutated={() => setRefreshCounter((value) => value + 1)} />
    </main>
  )
}
