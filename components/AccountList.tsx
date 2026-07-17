'use client'

import { Account, formatCents } from '@/lib/api'

type AccountWithBalance = Account & { balanceCents: number | null }

export default function AccountList({ accounts }: { accounts: AccountWithBalance[] }) {
  if (accounts.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-graphite/25 p-6 text-sm text-chalk/50">
        No accounts yet. Accounts are seeded automatically when the backend starts.
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {accounts.map((account) => (
        <div
          key={account.id}
          className="rounded-lg border border-line bg-graphite/50 p-4 transition-colors hover:border-accent/35"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.16em] text-chalk/45">
                {account.type}
              </p>
              <p className="mt-1 truncate font-medium text-chalk">{account.name}</p>
            </div>
            <span className="rounded-full border border-line bg-carbon/60 px-2 py-0.5 font-mono text-[11px] text-chalk/42">
              #{account.id}
            </span>
          </div>
          <p className="truncate font-mono text-xl font-semibold text-accent">
            {account.balanceCents === null ? '—' : formatCents(account.balanceCents)}
          </p>
        </div>
      ))}
    </div>
  )
}
