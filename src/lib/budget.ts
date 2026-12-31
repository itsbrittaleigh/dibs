import type { BucketId, Category, Expense, TransactionType } from '@/types/database'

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

export const UNCATEGORIZED_FILTER_KEY = '__uncategorized__'
export const NO_BUCKET_FILTER_KEY = '__no_bucket__'

export interface TransactionFilterState {
  search: string
  types: TransactionType[]
  categoryIds: string[]
  buckets: string[]
  dateFrom: string
  dateTo: string
}

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilterState = {
  search: '',
  types: [],
  categoryIds: [],
  buckets: [],
  dateFrom: '',
  dateTo: '',
}

export type TransactionSortField = 'date' | 'amount' | 'category' | 'bucket' | 'type'
export type TransactionSortDirection = 'asc' | 'desc'

export interface TransactionSortState {
  field: TransactionSortField
  direction: TransactionSortDirection
}

export const DEFAULT_TRANSACTION_SORT: TransactionSortState = {
  field: 'date',
  direction: 'desc',
}

export function hasActiveTransactionFilters(filters: TransactionFilterState): boolean {
  return (
    filters.search.trim() !== '' ||
    filters.types.length > 0 ||
    filters.categoryIds.length > 0 ||
    filters.buckets.length > 0 ||
    filters.dateFrom !== '' ||
    filters.dateTo !== ''
  )
}

export function filterTransactions(
  transactions: Expense[],
  filters: TransactionFilterState,
): Expense[] {
  const searchQuery = filters.search.trim().toLowerCase()

  return transactions.filter((tx) => {
    if (searchQuery && !tx.note.toLowerCase().includes(searchQuery)) {
      return false
    }
    if (filters.types.length > 0 && !filters.types.includes(tx.type)) {
      return false
    }
    if (filters.categoryIds.length > 0) {
      const catKey = tx.category_id ?? UNCATEGORIZED_FILTER_KEY
      if (!filters.categoryIds.includes(catKey)) {
        return false
      }
    }
    if (filters.buckets.length > 0) {
      const bucketKey = tx.bucket ?? NO_BUCKET_FILTER_KEY
      if (!filters.buckets.includes(bucketKey)) {
        return false
      }
    }
    if (filters.dateFrom && tx.occurred_on < filters.dateFrom) {
      return false
    }
    if (filters.dateTo && tx.occurred_on > filters.dateTo) {
      return false
    }
    return true
  })
}

function compareRecentDateDesc(a: Expense, b: Expense): number {
  const dateCmp = b.occurred_on.localeCompare(a.occurred_on)
  if (dateCmp !== 0) return dateCmp
  return b.created_at.localeCompare(a.created_at)
}

export function sortTransactions(
  transactions: Expense[],
  sort: TransactionSortState,
  categoryMap: Map<string, string>,
): Expense[] {
  const dir = sort.direction === 'asc' ? 1 : -1

  return [...transactions].sort((a, b) => {
    if (sort.field === 'date') {
      const dateCmp = a.occurred_on.localeCompare(b.occurred_on)
      if (dateCmp !== 0) return dateCmp * dir
      return a.created_at.localeCompare(b.created_at) * dir
    }

    if (sort.field === 'amount') {
      const amtCmp = a.amount_cents - b.amount_cents
      if (amtCmp !== 0) return amtCmp * dir
      return compareRecentDateDesc(a, b)
    }

    if (sort.field === 'category') {
      const aCat = a.category_id ? categoryMap.get(a.category_id) : undefined
      const bCat = b.category_id ? categoryMap.get(b.category_id) : undefined
      if (!aCat && !bCat) return compareRecentDateDesc(a, b)
      if (!aCat) return 1
      if (!bCat) return -1
      const cmp = aCat.localeCompare(bCat)
      if (cmp !== 0) return cmp * dir
      return compareRecentDateDesc(a, b)
    }

    if (sort.field === 'bucket') {
      const aBucket = a.bucket ? getBucketLabel(a.bucket) : undefined
      const bBucket = b.bucket ? getBucketLabel(b.bucket) : undefined
      if (!aBucket && !bBucket) return compareRecentDateDesc(a, b)
      if (!aBucket) return 1
      if (!bBucket) return -1
      const cmp = aBucket.localeCompare(bBucket)
      if (cmp !== 0) return cmp * dir
      return compareRecentDateDesc(a, b)
    }

    const typeCmp = a.type.localeCompare(b.type)
    if (typeCmp !== 0) return typeCmp * dir
    return compareRecentDateDesc(a, b)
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

export function formatShortDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) return isoDate
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function formatMonthKey(key: MonthKey): string {
  const mm = String(key.month).padStart(2, '0')
  return `${key.year}-${mm}`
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

export interface CategoryBudgetSnapshot {
  id: string
  effective_month: string // YYYY-MM
  limitsByCategoryId: Record<string, number>
}

export interface CategoryBudgetRow {
  categoryId: string
  categoryName: string
  limitCents: number
  expenseCents: number
  reimbursementCents: number
  netCents: number
  remainingCents: number
}

export interface CategoryBudgetComparison {
  effectiveMonth: string
  totalBudgetedCents: number
  totalNetSpendCents: number
  totalRemainingCents: number
  rows: CategoryBudgetRow[]
}

export function resolveActiveBudget(
  snapshots: CategoryBudgetSnapshot[],
  key: MonthKey,
): CategoryBudgetSnapshot | null {
  const target = formatMonthKey(key)
  let best: CategoryBudgetSnapshot | null = null
  for (const snap of snapshots) {
    if (snap.effective_month <= target) {
      if (!best || snap.effective_month > best.effective_month) {
        best = snap
      }
    }
  }
  return best
}

export function computeCategoryBudgetComparison(
  transactions: Pick<Expense, 'type' | 'category_id' | 'amount_cents'>[],
  categories: Pick<Category, 'id' | 'name'>[],
  activeBudget: CategoryBudgetSnapshot,
): CategoryBudgetComparison {
  const expenseByCategory: Record<string, number> = {}
  const reimbursementByCategory: Record<string, number> = {}

  for (const tx of transactions) {
    if (!tx.category_id) continue
    if (tx.type === 'income') {
      reimbursementByCategory[tx.category_id] =
        (reimbursementByCategory[tx.category_id] ?? 0) + tx.amount_cents
    } else {
      expenseByCategory[tx.category_id] =
        (expenseByCategory[tx.category_id] ?? 0) + tx.amount_cents
    }
  }

  const rows: CategoryBudgetRow[] = categories.map((cat) => {
    const limitCents = activeBudget.limitsByCategoryId[cat.id] ?? 0
    const expenseCents = expenseByCategory[cat.id] ?? 0
    const reimbursementCents = reimbursementByCategory[cat.id] ?? 0
    const netCents = expenseCents - reimbursementCents
    return {
      categoryId: cat.id,
      categoryName: cat.name,
      limitCents,
      expenseCents,
      reimbursementCents,
      netCents,
      remainingCents: limitCents - netCents,
    }
  })

  const totalBudgetedCents = rows.reduce((sum, r) => sum + r.limitCents, 0)
  const totalNetSpendCents = rows.reduce((sum, r) => sum + r.netCents, 0)

  return {
    effectiveMonth: activeBudget.effective_month,
    totalBudgetedCents,
    totalNetSpendCents,
    totalRemainingCents: totalBudgetedCents - totalNetSpendCents,
    rows,
  }
}
