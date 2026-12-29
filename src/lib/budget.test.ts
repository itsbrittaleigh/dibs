import { describe, expect, it } from 'vitest'
import {
  BUCKETS,
  computeMonthlyBenchmarks,
  DEFAULT_ALLOCATIONS,
  formatMonthLabel,
  getMonthRange,
  shiftMonth,
  validateAllocations,
} from './budget'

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
})
