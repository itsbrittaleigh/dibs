import type { BucketId, Expense } from '@/types/database'

export interface BucketMeta {
  id: BucketId
  label: string
}

export const BUCKETS: readonly BucketMeta[] = [
  { id: 'needs', label: 'Needs' },
  { id: 'fun', label: 'Fun' },
  { id: 'future_you', label: 'Future you' },
] as const

export interface BucketAllocations {
  needs: number
  fun: number
  future_you: number
}

export const DEFAULT_ALLOCATIONS: BucketAllocations = {
  needs: 50,
  fun: 30,
  future_you: 20,
}

export interface MonthKey {
  year: number
  month: number // 1-12
}

export interface MonthRange {
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
}

export interface BucketBenchmark {
  id: BucketId
  label: string
  targetPct: number
  expenseCents: number
  reimbursementCents: number
  netCents: number
  actualPct: number | null
}

export interface MonthlyBenchmarks {
  totalIncomeCents: number
  totalNetSpendCents: number
  incomeDeltaCents: number
  buckets: BucketBenchmark[]
}

export function getBucketLabel(id: BucketId): string {
  return BUCKETS.find((b) => b.id === id)?.label ?? id
}

export function sortTransactionsByRecentDate(transactions: Expense[]): Expense[] {
  return [...transactions].sort((a, b) => {
    const dateCmp = b.occurred_on.localeCompare(a.occurred_on)
    if (dateCmp !== 0) return dateCmp
    return b.created_at.localeCompare(a.created_at)
  })
}

export function getCurrentMonthKey(now: Date = new Date()): MonthKey {
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  }
}

export function shiftMonth(key: MonthKey, delta: number): MonthKey {
  const date = new Date(key.year, key.month - 1 + delta, 1)
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
  }
}

export function formatMonthLabel(key: MonthKey): string {
  const date = new Date(key.year, key.month - 1, 1)
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function getMonthRange(key: MonthKey): MonthRange {
  const mm = String(key.month).padStart(2, '0')
  const lastDay = new Date(key.year, key.month, 0).getDate()
  const dd = String(lastDay).padStart(2, '0')
  return {
    startDate: `${key.year}-${mm}-01`,
    endDate: `${key.year}-${mm}-${dd}`,
  }
}

export function validateAllocations(allocations: BucketAllocations): string | null {
  const values = [allocations.needs, allocations.fun, allocations.future_you]
  if (values.some((v) => !Number.isInteger(v) || v < 0)) {
    return 'All bucket percentages must be non-negative whole numbers.'
  }
  const sum = allocations.needs + allocations.fun + allocations.future_you
  if (sum !== 100) {
    return `Bucket percentages must sum to 100% (currently ${sum}%).`
  }
  return null
}

export function computeMonthlyBenchmarks(
  transactions: Pick<Expense, 'type' | 'bucket' | 'amount_cents'>[],
  allocations: BucketAllocations,
): MonthlyBenchmarks {
  let totalIncomeCents = 0
  const expenseByBucket: Record<BucketId, number> = {
    needs: 0,
    fun: 0,
    future_you: 0,
  }
  const incomeByBucket: Record<BucketId, number> = {
    needs: 0,
    fun: 0,
    future_you: 0,
  }

  for (const tx of transactions) {
    if (tx.type === 'income') {
      if (tx.bucket === null) {
        totalIncomeCents += tx.amount_cents
      } else {
        incomeByBucket[tx.bucket] += tx.amount_cents
      }
    } else if (tx.bucket !== null) {
      expenseByBucket[tx.bucket] += tx.amount_cents
    }
  }

  const rawBuckets = BUCKETS.map((b) => {
    const expenseCents = expenseByBucket[b.id]
    const reimbursementCents = incomeByBucket[b.id]
    const netCents = expenseCents - reimbursementCents
    return {
      id: b.id,
      label: b.label,
      targetPct: allocations[b.id],
      expenseCents,
      reimbursementCents,
      netCents,
    }
  })

  const totalNetSpendCents = rawBuckets.reduce((sum, b) => sum + b.netCents, 0)
  const incomeDeltaCents = totalIncomeCents - totalNetSpendCents

  const buckets: BucketBenchmark[] = rawBuckets.map((b) => ({
    ...b,
    actualPct: totalNetSpendCents > 0 ? (b.netCents / totalNetSpendCents) * 100 : null,
  }))

  return {
    totalIncomeCents,
    totalNetSpendCents,
    incomeDeltaCents,
    buckets,
  }
}
