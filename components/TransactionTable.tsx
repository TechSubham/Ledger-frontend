'use client'

import { Account, Transaction, formatCents } from '@/lib/api'

function accountName(accounts: Account[], id: number): string {
  return accounts.find((a) => a.id === id)?.name ?? `#${id}`
}

export default function TransactionTable({
  transactions,
  accounts,
}: {
  transactions: Transaction[]
  accounts: Account[]
}) {
  if (transactions.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-graphite/25 p-6 text-sm text-chalk/50">
        No transactions recorded yet. Add one to get started.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-graphite/30">
      <table className="w-full table-fixed text-sm">
        <thead>
          <tr className="border-b border-line bg-graphite/75 text-left text-xs uppercase tracking-[0.16em] text-chalk/50">
            <th className="w-[35%] px-4 py-3">Description</th>
            <th className="px-4 py-3">Entries</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr
              key={tx.id}
              className="border-b border-line/70 transition-colors last:border-0 hover:bg-chalk/[0.03]"
            >
              <td className="px-4 py-4 align-top">
                <p className="font-medium text-chalk">{tx.description}</p>
                <p className="mt-1 font-mono text-xs text-chalk/38">TX #{tx.id}</p>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-col gap-2">
                  {tx.entries.map((entry, i) => (
                    <div
                      key={i}
                      className="flex min-w-0 items-center gap-3 rounded-md border border-line/75 bg-carbon/55 px-3 py-2 font-mono text-xs"
                    >
                      <span
                        className={`w-7 rounded border px-1.5 py-0.5 text-center ${
                          entry.type === 'debit'
                            ? 'border-debit/30 bg-debit/10 text-debit'
                            : 'border-credit/30 bg-credit/10 text-credit'
                        }`}
                      >
                        {entry.type === 'debit' ? 'DR' : 'CR'}
                      </span>
                      <span className="min-w-0 truncate text-chalk/70">
                        {accountName(accounts, entry.account_id)}
                      </span>
                      <span className="ml-auto shrink-0 text-chalk">
                        {formatCents(entry.amount_cents)}
                      </span>
                    </div>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
