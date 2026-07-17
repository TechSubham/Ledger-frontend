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
import AssistantChat from '@/components/AssistantChat'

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

  return (
    <main className="pb-10">
      <header className="mb-8 flex flex-col gap-5 border-b border-line/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-accent">
            Control room
          </p>
          <h1 className="text-3xl font-semibold text-chalk sm:text-4xl">AI-Ledger</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-chalk/60">
            Double-entry bookkeeping, verified in real time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {reconcileResult && (
            <div
              className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium shadow-lg shadow-black/15 ${
                reconcileResult.balanced
                  ? 'border-credit/40 bg-credit/10 text-credit'
                  : 'border-debit/40 bg-debit/10 text-debit'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {reconcileResult.balanced ? 'Ledger balanced' : 'Ledger unbalanced'}
            </div>
          )}
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-graphite/65 py-1 pl-3 pr-1 text-xs text-chalk/60">
            <span className="max-w-[12rem] truncate">{user.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-carbon px-2.5 py-1 font-medium text-chalk/70 transition hover:bg-chalk hover:text-carbon"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {loadError && (
        <div className="mb-6 rounded-lg border border-debit/40 bg-debit/10 p-4 text-sm text-debit">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-lg border border-line bg-graphite/45"
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Net balance"
              value={formatCents(netBalance)}
              detail={`${knownBalances.length} account balances loaded`}
              tone="accent"
            />
            <SummaryCard
              label="Transaction volume"
              value={formatCents(totalDebits)}
              detail={`${transactions.length} transaction${transactions.length === 1 ? '' : 's'} recorded`}
              tone="credit"
            />
            <SummaryCard
              label="Reconciliation"
              value={reconcileResult?.balanced ? 'Balanced' : 'Attention'}
              detail={
                reconcileResult
                  ? `${formatCents(reconcileResult.total_debits)} debits matched`
                  : 'Waiting for API response'
              }
              tone={reconcileResult?.balanced ? 'credit' : 'debit'}
            />
            <SummaryCard
              label="Latest activity"
              value={latestTransaction ? `#${latestTransaction.id}` : 'None'}
              detail={latestTransaction?.description ?? 'No transactions recorded'}
              tone="amber"
            />
          </section>

          {pendingBalances > 0 && (
            <div className="rounded-lg border border-amber/30 bg-amber/10 px-4 py-3 text-sm text-amber">
              {pendingBalances} account balance{pendingBalances === 1 ? '' : 's'} could not be loaded.
            </div>
          )}

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px] xl:items-start">
            <section className="rounded-lg border border-line bg-carbon/55 p-4 shadow-2xl shadow-black/20 backdrop-blur">
              <SectionHeader
                label="Accounts"
                meta={`${accounts.length} open account${accounts.length === 1 ? '' : 's'}`}
              />
              <AccountList accounts={accounts} />
            </section>

            <div className="flex flex-col gap-6 xl:sticky xl:top-6">
              <section className="rounded-lg border border-line bg-carbon/55 p-4 shadow-2xl shadow-black/20 backdrop-blur">
                <SectionHeader label="Record a transaction" meta="Double-entry" />
                <AddTransactionForm accounts={accounts} onSubmit={handleCreateTransaction} />
              </section>

              {/* <AssistantChat /> */}
            </div>
          </div>

          <section className="rounded-lg border border-line bg-carbon/55 p-4 shadow-2xl shadow-black/20 backdrop-blur">
            <SectionHeader label="Transactions" meta={`${transactions.length} total`} />
            <TransactionTable transactions={transactions} accounts={accounts} />
          </section>
        </div>
      )}
    </main>
  )
}

function SummaryCard({
  label,
  value,
  detail,
  tone,
}: {
  label: string
  value: string
  detail: string
  tone: 'accent' | 'credit' | 'debit' | 'amber'
}) {
  const toneClasses = {
    accent: 'text-accent bg-accent/10 border-accent/20',
    credit: 'text-credit bg-credit/10 border-credit/20',
    debit: 'text-debit bg-debit/10 border-debit/20',
    amber: 'text-amber bg-amber/10 border-amber/20',
  }

  return (
    <article className="rounded-lg border border-line bg-graphite/65 p-4 shadow-xl shadow-black/15">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-chalk/45">
          {label}
        </p>
        <span className={`h-2.5 w-2.5 rounded-full border ${toneClasses[tone]}`} />
      </div>
      <p className="min-w-0 truncate font-mono text-2xl font-semibold text-chalk">
        {value}
      </p>
      <p className="mt-2 truncate text-sm text-chalk/52">{detail}</p>
    </article>
  )
}

function SectionHeader({ label, meta }: { label: string; meta: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-chalk/62">
        {label}
      </h2>
      <span className="rounded-full border border-line bg-graphite/60 px-2.5 py-1 text-xs text-chalk/45">
        {meta}
      </span>
    </div>
  )
}
