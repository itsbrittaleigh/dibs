import { describe, expect, it } from 'vitest'
import {
  BUCKETS,
  computeCategoryBudgetComparison,
  computeMonthlyBenchmarks,
  DEFAULT_ALLOCATIONS,
  DEFAULT_TRANSACTION_FILTERS,
  filterTransactions,
  formatMonthKey,
  formatMonthLabel,
  formatShortDate,
  getMonthRange,
  hasActiveTransactionFilters,
  NO_BUCKET_FILTER_KEY,
  resolveActiveBudget,
  shiftMonth,
  sortTransactions,
  UNCATEGORIZED_FILTER_KEY,
  validateAllocations,
} from './budget'
import type { Expense } from '@/types/database'

describe('budget utilities', () => {
  it('defines the three immutable buckets and 50/30/20 defaults', () => {
    expect(BUCKETS.map((b) => b.label)).toEqual(['Needs', 'Fun', 'Future you'])
    expect(DEFAULT_ALLOCATIONS).toEqual({ needs: 50, fun: 30, future_you: 20 })
  })

  it('computes month ranges and shifts across year boundaries', () => {
    expect(getMonthRange({ year: 2026, month: 2 })).toEqual({
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    })
    expect(getMonthRange({ year: 2024, month: 2 })).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    })
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 })
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 })
    expect(formatMonthLabel({ year: 2026, month: 12 })).toBe('December 2026')
  })

  it('validates that custom allocations are non-negative integers summing to 100', () => {
    expect(validateAllocations({ needs: 60, fun: 20, future_you: 20 })).toBeNull()
    expect(validateAllocations({ needs: 50, fun: 30, future_you: 10 })).toMatch(/sum to 100%/i)
    expect(validateAllocations({ needs: -10, fun: 60, future_you: 50 })).toMatch(/non-negative/i)
    expect(validateAllocations({ needs: 50.5, fun: 29.5, future_you: 20 })).toMatch(/whole numbers/i)
  })

  it('computes monthly benchmarks as share of total net spend with reimbursement offsets', () => {
    const result = computeMonthlyBenchmarks(
      [
        { type: 'income', bucket: null, amount_cents: 400_000 },
        { type: 'expense', bucket: 'needs', amount_cents: 160_000 },
        { type: 'expense', bucket: 'fun', amount_cents: 100_000 },
        { type: 'income', bucket: 'fun', amount_cents: 20_000 },
        { type: 'expense', bucket: 'future_you', amount_cents: 80_000 },
      ],
      DEFAULT_ALLOCATIONS,
    )

    // Total net spend = 160k + (100k - 20k) + 80k = 320k
    expect(result.totalIncomeCents).toBe(400_000)
    expect(result.totalNetSpendCents).toBe(320_000)
    expect(result.incomeDeltaCents).toBe(80_000)

    const needs = result.buckets.find((b) => b.id === 'needs')!
    expect(needs.netCents).toBe(160_000)
    expect(needs.actualPct).toBeCloseTo(50)

    const fun = result.buckets.find((b) => b.id === 'fun')!
    expect(fun.expenseCents).toBe(100_000)
    expect(fun.reimbursementCents).toBe(20_000)
    expect(fun.netCents).toBe(80_000)
    expect(fun.actualPct).toBeCloseTo(25)

    const future = result.buckets.find((b) => b.id === 'future_you')!
    expect(future.netCents).toBe(80_000)
    expect(future.actualPct).toBeCloseTo(25)
  })

  it('computes negative incomeDeltaCents when spend exceeds income while bucket percentages still sum to 100', () => {
    const result = computeMonthlyBenchmarks(
      [
        { type: 'income', bucket: null, amount_cents: 300_000 },
        { type: 'expense', bucket: 'needs', amount_cents: 200_000 },
        { type: 'expense', bucket: 'fun', amount_cents: 200_000 },
      ],
      DEFAULT_ALLOCATIONS,
    )

    expect(result.incomeDeltaCents).toBe(-100_000)
    expect(result.buckets[0].actualPct).toBeCloseTo(50)
    expect(result.buckets[1].actualPct).toBeCloseTo(50)
    expect(result.buckets[2].actualPct).toBeCloseTo(0)
  })

  it('returns null percentages when total net spend is zero', () => {
    const result = computeMonthlyBenchmarks(
      [{ type: 'income', bucket: null, amount_cents: 400_000 }],
      DEFAULT_ALLOCATIONS,
    )

    expect(result.totalIncomeCents).toBe(400_000)
    expect(result.totalNetSpendCents).toBe(0)
    expect(result.buckets[0].actualPct).toBeNull()
  })

  it('resolves active category budget snapshots by effective_month timeline', () => {
    const snapshots = [
      { id: 'b2', effective_month: '2026-12', limitsByCategoryId: { ent: 10_000 } },
      { id: 'b1', effective_month: '2026-10', limitsByCategoryId: { ent: 20_000 } },
    ]

    expect(formatMonthKey({ year: 2026, month: 9 })).toBe('2026-09')
    expect(resolveActiveBudget(snapshots, { year: 2026, month: 9 })).toBeNull()
    expect(resolveActiveBudget(snapshots, { year: 2026, month: 10 })?.id).toBe('b1')
    expect(resolveActiveBudget(snapshots, { year: 2026, month: 11 })?.id).toBe('b1')
    expect(resolveActiveBudget(snapshots, { year: 2026, month: 12 })?.id).toBe('b2')
    expect(resolveActiveBudget(snapshots, { year: 2027, month: 1 })?.id).toBe('b2')
  })

  it('computes category net spend with reimbursements and $0 defaults for new categories', () => {
    const activeBudget = {
      id: 'b1',
      effective_month: '2026-10',
      limitsByCategoryId: { groc: 50_000, ent: 20_000 },
    }
    const categories = [
      { id: 'groc', name: 'Groceries' },
      { id: 'ent', name: 'Entertainment' },
      { id: 'child', name: 'Childcare' }, // added after snapshot
    ]
    const transactions = [
      { type: 'expense' as const, category_id: 'groc', amount_cents: 45_000 },
      { type: 'income' as const, category_id: 'groc', amount_cents: 10_000 },
      { type: 'expense' as const, category_id: 'ent', amount_cents: 17_500 },
      { type: 'income' as const, category_id: null, amount_cents: 400_000 },
    ]

    const comparison = computeCategoryBudgetComparison(transactions, categories, activeBudget)
    expect(comparison.totalBudgetedCents).toBe(70_000)
    expect(comparison.totalNetSpendCents).toBe(52_500)
    expect(comparison.totalRemainingCents).toBe(17_500)

    const groc = comparison.rows.find((r) => r.categoryId === 'groc')!
    expect(groc.netCents).toBe(35_000)
    expect(groc.remainingCents).toBe(15_000)

    const child = comparison.rows.find((r) => r.categoryId === 'child')!
    expect(child.limitCents).toBe(0)
    expect(child.netCents).toBe(0)
  })
})

describe('transaction filtering and sorting', () => {
  const sampleTransactions: Expense[] = [
    {
      id: 't1',
      user_id: 'u1',
      type: 'expense',
      bucket: 'needs',
      category_id: 'groc',
      amount_cents: 4500,
      occurred_on: '2026-12-10',
      note: 'Supermarket',
      created_at: '2026-12-10T10:00:00Z',
      updated_at: '2026-12-10T10:00:00Z',
    },
    {
      id: 't2',
      user_id: 'u1',
      type: 'expense',
      bucket: 'fun',
      category_id: 'rest',
      amount_cents: 3200,
      occurred_on: '2026-12-15',
      note: 'Dinner',
      created_at: '2026-12-15T19:00:00Z',
      updated_at: '2026-12-15T19:00:00Z',
    },
    {
      id: 't3',
      user_id: 'u1',
      type: 'income',
      bucket: null,
      category_id: null,
      amount_cents: 250_000,
      occurred_on: '2026-12-01',
      note: 'Paycheck',
      created_at: '2026-12-01T09:00:00Z',
      updated_at: '2026-12-01T09:00:00Z',
    },
    {
      id: 't4',
      user_id: 'u1',
      type: 'income',
      bucket: 'fun',
      category_id: 'trav',
      amount_cents: 5000,
      occurred_on: '2026-12-20',
      note: 'Flight refund',
      created_at: '2026-12-20T12:00:00Z',
      updated_at: '2026-12-20T12:00:00Z',
    },
    {
      id: 't5',
      user_id: 'u1',
      type: 'expense',
      bucket: 'future_you',
      category_id: 'groc',
      amount_cents: 1000,
      occurred_on: '2026-12-22',
      note: 'Bulk pantry',
      created_at: '2026-12-22T08:00:00Z',
      updated_at: '2026-12-22T08:00:00Z',
    },
  ]

  const categoryMap = new Map([
    ['groc', 'Groceries'],
    ['rest', 'Restaurants'],
    ['trav', 'Travel'],
  ])

  it('filters by multi-select category, bucket, and type with AND across fields and OR within fields', () => {
    const filtered = filterTransactions(sampleTransactions, {
      ...DEFAULT_TRANSACTION_FILTERS,
      types: ['expense'],
      categoryIds: ['groc', 'rest'],
      buckets: ['needs', 'fun'],
    })

    expect(filtered.map((t) => t.id)).toEqual(['t1', 't2'])
  })

  it('supports filtering for uncategorized and unbucketed transactions', () => {
    const uncategorized = filterTransactions(sampleTransactions, {
      ...DEFAULT_TRANSACTION_FILTERS,
      categoryIds: [UNCATEGORIZED_FILTER_KEY],
    })
    expect(uncategorized.map((t) => t.id)).toEqual(['t3'])

    const noBucketOrNeeds = filterTransactions(sampleTransactions, {
      ...DEFAULT_TRANSACTION_FILTERS,
      buckets: [NO_BUCKET_FILTER_KEY, 'needs'],
    })
    expect(noBucketOrNeeds.map((t) => t.id)).toEqual(['t1', 't3'])
  })

  it('filters by inclusive From and To date bounds', () => {
    const bounded = filterTransactions(sampleTransactions, {
      ...DEFAULT_TRANSACTION_FILTERS,
      dateFrom: '2026-12-10',
      dateTo: '2026-12-20',
    })
    expect(bounded.map((t) => t.id)).toEqual(['t1', 't2', 't4'])

    const singleDay = filterTransactions(sampleTransactions, {
      ...DEFAULT_TRANSACTION_FILTERS,
      dateFrom: '2026-12-15',
      dateTo: '2026-12-15',
    })
    expect(singleDay.map((t) => t.id)).toEqual(['t2'])
  })

  it('sorts by date descending and ascending with created_at tie-breaker', () => {
    const desc = sortTransactions(sampleTransactions, { field: 'date', direction: 'desc' }, categoryMap)
    expect(desc.map((t) => t.id)).toEqual(['t5', 't4', 't2', 't1', 't3'])

    const asc = sortTransactions(sampleTransactions, { field: 'date', direction: 'asc' }, categoryMap)
    expect(asc.map((t) => t.id)).toEqual(['t3', 't1', 't2', 't4', 't5'])
  })

  it('sorts by category, bucket, and type placing null values last and breaking ties by recent date', () => {
    const byCatAsc = sortTransactions(
      sampleTransactions,
      { field: 'category', direction: 'asc' },
      categoryMap,
    )
    // Groceries (t5 Dec 22, t1 Dec 10), Restaurants (t2), Travel (t4), Uncategorized (t3)
    expect(byCatAsc.map((t) => t.id)).toEqual(['t5', 't1', 't2', 't4', 't3'])

    const byCatDesc = sortTransactions(
      sampleTransactions,
      { field: 'category', direction: 'desc' },
      categoryMap,
    )
    // Travel (t4), Restaurants (t2), Groceries (t5 Dec 22, t1 Dec 10), Uncategorized (t3 still last)
    expect(byCatDesc.map((t) => t.id)).toEqual(['t4', 't2', 't5', 't1', 't3'])

    const byBucketAsc = sortTransactions(
      sampleTransactions,
      { field: 'bucket', direction: 'asc' },
      categoryMap,
    )
    // Fun (t4 Dec 20, t2 Dec 15), Future you (t5), Needs (t1), No bucket (t3)
    expect(byBucketAsc.map((t) => t.id)).toEqual(['t4', 't2', 't5', 't1', 't3'])

    const byTypeDesc = sortTransactions(
      sampleTransactions,
      { field: 'type', direction: 'desc' },
      categoryMap,
    )
    // income (t4 Dec 20, t3 Dec 01), expense (t5 Dec 22, t2 Dec 15, t1 Dec 10)
    expect(byTypeDesc.map((t) => t.id)).toEqual(['t4', 't3', 't5', 't2', 't1'])
  })

  it('filters by case-insensitive note search and reports active state', () => {
    expect(hasActiveTransactionFilters(DEFAULT_TRANSACTION_FILTERS)).toBe(false)
    expect(hasActiveTransactionFilters({ ...DEFAULT_TRANSACTION_FILTERS, search: '  ' })).toBe(
      false,
    )
    expect(hasActiveTransactionFilters({ ...DEFAULT_TRANSACTION_FILTERS, search: 'refund' })).toBe(
      true,
    )

    const matched = filterTransactions(sampleTransactions, {
      ...DEFAULT_TRANSACTION_FILTERS,
      search: '  REFUND ',
    })
    expect(matched.map((t) => t.id)).toEqual(['t4'])
  })

  it('sorts by amount ascending and descending with recent-date tie-breaker', () => {
    const byAmtDesc = sortTransactions(
      sampleTransactions,
      { field: 'amount', direction: 'desc' },
      categoryMap,
    )
    // t3: 250000, t4: 5000, t1: 4500, t2: 3200, t5: 1000
    expect(byAmtDesc.map((t) => t.id)).toEqual(['t3', 't4', 't1', 't2', 't5'])

    const byAmtAsc = sortTransactions(
      sampleTransactions,
      { field: 'amount', direction: 'asc' },
      categoryMap,
    )
    expect(byAmtAsc.map((t) => t.id)).toEqual(['t5', 't2', 't1', 't4', 't3'])

    const tied = sortTransactions(
      [
        { ...sampleTransactions[0], id: 'old', amount_cents: 1000, occurred_on: '2026-12-01' },
        { ...sampleTransactions[0], id: 'new', amount_cents: 1000, occurred_on: '2026-12-20' },
      ],
      { field: 'amount', direction: 'asc' },
      categoryMap,
    )
    expect(tied.map((t) => t.id)).toEqual(['new', 'old'])
  })

  it('formats YYYY-MM-DD as a friendly short date without UTC shift', () => {
    expect(formatShortDate('2026-12-31')).toBe('Dec 31')
    expect(formatShortDate('2026-01-01')).toBe('Jan 1')
    expect(formatShortDate('invalid')).toBe('invalid')
  })
})
