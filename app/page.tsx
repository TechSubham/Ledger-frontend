'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  api,
  Account,
  AuthError,
  AuthUser,
  Entry,
  ReconcileResult,
  Transaction,
  formatCents,
} from '@/lib/api'
import AccountList from '@/components/AccountList'
import TransactionTable from '@/components/TransactionTable'
import AddTransactionForm from '@/components/AddTransactionForm'
import AuthPanel from '@/components/AuthPanel'
import AssistantPopup from '@/components/AssistantPopup'

type AccountWithBalance = Account & { balanceCents: number | null }

export default function DashboardPage() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [accounts, setAccounts] = useState<AccountWithBalance[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [reconcileResult, setReconcileResult] = useState<ReconcileResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const activeUserIdRef = useRef<number | null>(null)

  const clearLedgerData = useCallback(() => {
    setAccounts([])
    setTransactions([])
    setReconcileResult(null)
    setLoadError(null)
  }, [])

  const switchUser = useCallback(
    (nextUser: AuthUser | null) => {
      activeUserIdRef.current = nextUser?.id ?? null
      clearLedgerData()
      setUser(nextUser)
    },
    [clearLedgerData]
  )

  const loadData = useCallback(
    async (userId: number) => {
      setLoadError(null)
      setLoading(true)
      try {
        const [accountList, txList, reconcile] = await Promise.all([
          api.listAccounts(),
          api.listTransactions(),
          api.reconcile(),
        ])

        const withBalances = await Promise.all(
          accountList.map(async (a) => {
            try {
              const { balance_cents } = await api.getBalance(a.id)
              return { ...a, balanceCents: balance_cents }
            } catch {
              return { ...a, balanceCents: null }
            }
          })
        )

        if (activeUserIdRef.current !== userId) {
          return
        }

        const accountIDs = new Set(accountList.map((account) => account.id))
        const scopedTransactions = txList.filter((tx) =>
          tx.entries.length > 0 && tx.entries.every((entry) => accountIDs.has(entry.account_id))
        )

        setAccounts(withBalances)
        setTransactions(scopedTransactions)
        setReconcileResult(reconcile)
      } catch (err) {
        if (err instanceof AuthError) {
          switchUser(null)
          return
        }
        setLoadError(
          err instanceof Error
            ? `${err.message} - is the Go API running on localhost:8080?`
            : 'Failed to load data from the API.'
        )
      } finally {
        setLoading(false)
      }
    },
    [switchUser]
  )

  useEffect(() => {
    async function restoreSession() {
      try {
        const currentUser = await api.me()
        switchUser(currentUser)
      } catch {
        switchUser(null)
      } finally {
        setCheckingAuth(false)
      }
    }

    restoreSession()
  }, [])

  useEffect(() => {
    if (user) {
      loadData(user.id)
    }
  }, [loadData, user])

  // idempotencyKey originates in AddTransactionForm and is passed straight
  // through here so retries remain safe without this page owning the key.
  async function handleCreateTransaction(description: string, entries: Entry[], idempotencyKey: string) {
    await api.createTransaction(description, entries, idempotencyKey)
    if (user) {
      await loadData(user.id)
    }
  }

  async function handleLogout() {
    try {
      await api.logout()
    } catch {
      // Local token removal is the important part for the client.
    } finally {
      switchUser(null)
    }
  }

  const knownBalances = accounts
    .map((account) => account.balanceCents)
    .filter((balance): balance is number => balance !== null)
  const netBalance = knownBalances.reduce((sum, balance) => sum + balance, 0)
  const totalDebits = transactions.reduce(
    (sum, tx) =>
      sum +
      tx.entries
        .filter((entry) => entry.type === 'debit')
        .reduce((entrySum, entry) => entrySum + entry.amount_cents, 0),
    0
  )
  const pendingBalances = accounts.length - knownBalances.length
  const latestTransaction = transactions[0]

  if (checkingAuth) {
    return (
      <main className="flex min-h-[calc(100vh-5rem)] items-center justify-center">
        <div className="h-28 w-full max-w-md animate-pulse rounded-lg border border-line bg-graphite/45" />
      </main>
    )
  }

  if (!user) {
    return <AuthPanel onAuthenticated={switchUser} />
  }

  const firstName = user.email.split('@')[0]

  return (
    <main className="dashboard-page pb-12">
      <nav className="dashboard-nav" aria-label="Dashboard sections">
        <div className="nav-links">
          <a className="nav-link nav-link-active" href="#overview">Overview</a>
          <a className="nav-link" href="#accounts">Accounts <span>{accounts.length}</span></a>
          <a className="nav-link" href="/history">History <span>{transactions.length}</span></a>
        </div>
        <div className="nav-user">
          <span className="user-avatar" aria-hidden="true">{firstName.slice(0, 1).toUpperCase()}</span>
          <span className="hidden max-w-48 truncate sm:inline">{user.email}</span>
          <button type="button" onClick={handleLogout} className="signout-button">Sign out</button>
        </div>
      </nav>

      {loadError && <div className="mb-6 rounded-xl border border-debit/40 bg-debit/10 p-4 text-sm text-debit" role="alert">{loadError}</div>}

      <section id="overview" className="welcome-row">
        <div>
          <p className="section-kicker">YOUR FINANCIAL SPACE</p>
          <h1 className="dashboard-heading">Your ledger, at a glance.</h1>
          <p className="welcome-copy">Here’s what’s happening across your accounts.</p>
        </div>
        <button type="button" onClick={() => loadData(user.id)} className="refresh-button" disabled={loading}>
          <span aria-hidden="true" className={loading ? 'refresh-icon is-spinning' : 'refresh-icon'}>↻</span>
          {loading ? 'Updating' : 'Refresh overview'}
        </button>
      </section>

      {loading && accounts.length === 0 && transactions.length === 0 ? (
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="h-64 animate-pulse rounded-3xl border border-line bg-graphite/55" />
          <div className="h-64 animate-pulse rounded-3xl border border-line bg-graphite/55" />
        </div>
      ) : (
        <>
          <section className="overview-grid" aria-label="Ledger summary">
            <article className="balance-hero">
              <div className="hero-topline"><span className="hero-label">NET BALANCE</span><span className="balance-mark">₹</span></div>
              <p className="hero-value">{formatCents(netBalance)}</p>
              <p className="hero-footnote">Across {accounts.length} accounts · {knownBalances.length} balances up to date</p>
              <div className="hero-bottom">
                <a href="#accounts" className="hero-action">Explore accounts <span aria-hidden="true">↗</span></a>
                <div className="hero-status">
                  <span className={`status-dot ${!reconcileResult ? 'status-pending' : reconcileResult.balanced ? 'status-good' : 'status-warn'}`} />
                  {reconcileResult ? (reconcileResult.balanced ? 'All entries balanced' : 'Review reconciliation') : 'Checking ledger'}
                </div>
              </div>
              <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            </article>

            <div className="summary-stack">
              <article className="overview-stat">
                <div className="stat-icon stat-icon-green" aria-hidden="true">↗</div>
                <div><p className="stat-label">Total activity</p><p className="stat-value">{formatCents(totalDebits)}</p><p className="stat-note">{transactions.length} recorded transactions</p></div>
              </article>
              <article className="overview-stat">
                <div className="stat-icon stat-icon-blue" aria-hidden="true">▤</div>
                <div><p className="stat-label">Accounts tracked</p><p className="stat-value">{accounts.length}</p><p className="stat-note">{pendingBalances ? `${pendingBalances} balance${pendingBalances === 1 ? '' : 's'} unavailable` : 'All account balances loaded'}</p></div>
              </article>
              <article className="overview-stat latest-stat">
                <div className="stat-icon stat-icon-gold" aria-hidden="true">◷</div>
                <div className="min-w-0"><p className="stat-label">Latest entry</p><p className="stat-value truncate">{latestTransaction?.description ?? 'Nothing yet'}</p><p className="stat-note">{latestTransaction ? `Transaction #${latestTransaction.id}` : 'Your activity will appear here'}</p></div>
              </article>
            </div>
          </section>

          <div className="workspace-grid">
            <div className="workspace-main">
              <section id="accounts" className="content-panel">
                <div className="panel-heading">
                  <div><p className="section-kicker">YOUR MONEY, ORGANIZED</p><h2>Accounts</h2><p className="panel-subtitle">Balances across the places you keep money.</p></div>
                  <span className="panel-count">{accounts.length} total</span>
                </div>
                <AccountList accounts={accounts} />
              </section>

              <section id="activity" className="content-panel activity-panel">
                <div className="panel-heading">
                  <div><p className="section-kicker">THE PAPER TRAIL</p><h2>Recent activity</h2><p className="panel-subtitle">Your latest ledger entries.</p></div>
                  <a href="/history" className="history-link">Full history <span aria-hidden="true">↗</span></a>
                </div>
                <TransactionTable transactions={transactions.slice(0, 3)} accounts={accounts} />
              </section>
            </div>

            <aside className="workspace-side" aria-label="Ledger tools">
              <section id="new-entry" className="content-panel entry-panel">
                <div className="panel-heading compact-heading"><div><p className="section-kicker">ADD TO YOUR LEDGER</p><h2>New transaction</h2><p className="panel-subtitle">Keep both sides in balance.</p></div><span className="entry-symbol" aria-hidden="true">＋</span></div>
                <AddTransactionForm accounts={accounts} onSubmit={handleCreateTransaction} />
              </section>
            </aside>
          </div>
        </>
      )}
      <AssistantPopup onLedgerMutated={() => (user ? loadData(user.id) : undefined)} />
    </main>
  )
}
