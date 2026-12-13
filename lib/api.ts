// Thin fetch wrapper around the Go ledger API. Kept in one place so
// the base URL and error handling logic only exist once.

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || '/api'

export type Account = {
  id: number
  name: string
  type: 'asset' | 'liability' | 'expense' | 'income' | 'equity'
}

export type Entry = {
  account_id: number
  type: 'debit' | 'credit'
  amount_cents: number
}

export type Transaction = {
  id: number
  description: string
  entries: Entry[]
}

export type ReconcileResult = {
  balanced: boolean
  total_debits: number
  total_credits: number
}

export type AuthUser = {
  id: number
  email: string
}

export type AuthResponse = {
  expires_at: string
  user: AuthUser
}

export type AssistantHistoryItem = {
  role: 'user' | 'assistant'
  content: string
}

export type AssistantAction = {
  tool: string
  summary: string
}

export type AssistantResponse = {
  answer: string
  actions?: AssistantAction[]
  mutated?: boolean
}

export type AssistantStatus = {
  configured: boolean
  provider: string
  model?: string
}

export class AuthError extends Error {
  constructor(message = 'Authentication required') {
    super(message)
    this.name = 'AuthError'
  }
}

// Deprecated compatibility shims for older hot-reload bundles. Browser auth
// now uses an HttpOnly API cookie, so there is no JS-readable token to manage.
export function getAuthToken(): string | null {
  return null
}

export function setAuthToken(_token: string): void {
  // Intentionally empty.
}

export function clearAuthToken(): void {
  // Intentionally empty.
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers)
  if (options?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers,
    cache: 'no-store',
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    if (res.status === 401) {
      throw new AuthError(body.error || 'Authentication required')
    }
    throw new Error(body.error || `Request to ${path} failed with status ${res.status}`)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return res.json() as Promise<T>
}

// Generates a fresh idempotency key for a new transaction attempt.
// Falls back to a timestamp+random string if crypto.randomUUID isn't
// available (e.g. very old browsers or non-HTTPS contexts).
export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export const api = {
  register: (email: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<AuthUser>('/auth/me'),

  logout: () =>
    request<void>('/auth/logout', {
      method: 'POST',
    }),

  listAccounts: () => request<Account[]>('/accounts'),

  createAccount: (name: string, type: Account['type']) =>
    request<Account>('/accounts', {
      method: 'POST',
      body: JSON.stringify({ name, type }),
    }),

  getBalance: (accountId: number) =>
    request<{ account_id: number; balance_cents: number }>(`/accounts/${accountId}/balance`),

  listTransactions: () => request<Transaction[]>('/transactions'),

  // idempotencyKey is required (not optional) so callers can't
  // accidentally forget it on the one write path where retries are
  // most likely — a slow network or an accidental double-click.
  createTransaction: (description: string, entries: Entry[], idempotencyKey: string) =>
    request<Transaction>('/transactions', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ description, entries }),
    }),

  reconcile: () => request<ReconcileResult>('/reconcile'),

  assistantStatus: () => request<AssistantStatus>('/assistant/status'),

  assistantQuery: (question: string, history?: AssistantHistoryItem[]) =>
    request<AssistantResponse>('/assistant/query', {
      method: 'POST',
      body: JSON.stringify({
        question,
        history: history ?? [],
      }),
    }),
}

// Convenience formatter: cents -> "₹500.00"
export function formatCents(cents: number): string {
  return `₹${(cents / 100).toFixed(2)}`
}
