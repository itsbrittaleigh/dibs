import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getBucketAllocations, saveBucketAllocations } from './allocations'
import { createCategory, deleteCategory, listCategories } from './categories'
import {
  deleteCategoryBudgetSnapshot,
  listCategoryBudgets,
  saveCategoryBudgetSnapshot,
} from './categoryBudgets'
import { createExpense, deleteExpense, listExpenses, updateExpense } from './expenses'

const { fromMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: fromMock,
  },
}))

describe('categories, allocations & expenses services', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists categories ordered by name', async () => {
    const orderMock = vi.fn().mockResolvedValue({
      data: [{ id: 'c1', user_id: 'u1', name: 'Food', created_at: '2026-01-01' }],
      error: null,
    })
    fromMock.mockReturnValue({ select: () => ({ order: orderMock }) })

    const result = await listCategories()
    expect(fromMock).toHaveBeenCalledWith('categories')
    expect(orderMock).toHaveBeenCalledWith('name', { ascending: true })
    expect(result).toHaveLength(1)
  })

  it('maps duplicate category error code 23505 to a friendly message', async () => {
    const singleMock = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '23505', message: 'duplicate key' },
    })
    fromMock.mockReturnValue({
      insert: () => ({ select: () => ({ single: singleMock }) }),
    })

    await expect(createCategory('Food')).rejects.toThrow(
      'A category with that name already exists.',
    )
  })

  it('deletes unused categories and maps foreign key error 23503 to an in-use message', async () => {
    const eqSuccess = vi.fn().mockResolvedValue({ error: null })
    fromMock.mockReturnValueOnce({ delete: () => ({ eq: eqSuccess }) })
    await expect(deleteCategory('c1')).resolves.toBeUndefined()

    const eqInUse = vi.fn().mockResolvedValue({
      error: { code: '23503', message: 'violates foreign key constraint' },
    })
    fromMock.mockReturnValueOnce({ delete: () => ({ eq: eqInUse }) })
    await expect(deleteCategory('c2')).rejects.toThrow(
      'This category is used by existing transactions and cannot be deleted.',
    )
  })

  it('returns default allocations when none exist and upserts custom allocations', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValue({ data: null, error: null })
    fromMock.mockReturnValueOnce({ select: () => ({ maybeSingle: maybeSingleMock }) })

    const defaults = await getBucketAllocations()
    expect(defaults).toEqual({ needs: 50, fun: 30, future_you: 20 })

    const singleMock = vi.fn().mockResolvedValue({
      data: { needs_pct: 60, fun_pct: 20, future_you_pct: 20 },
      error: null,
    })
    fromMock.mockReturnValueOnce({
      upsert: () => ({ select: () => ({ single: singleMock }) }),
    })

    const saved = await saveBucketAllocations({ needs: 60, fun: 20, future_you: 20 })
    expect(saved).toEqual({ needs: 60, fun: 20, future_you: 20 })

    await expect(
      saveBucketAllocations({ needs: 60, fun: 30, future_you: 20 }),
    ).rejects.toThrow(/sum to 100%/i)
  })

  it('lists (with optional month range), creates, updates, and deletes transactions', async () => {
    const lteMock = vi.fn().mockResolvedValue({
      data: [{ id: 'e1', type: 'expense', bucket: 'needs', amount_cents: 1250 }],
      error: null,
    })
    const gteMock = vi.fn().mockReturnValue({ lte: lteMock })
    const secondOrder = vi.fn().mockReturnValue({ gte: gteMock })
    const firstOrder = vi.fn().mockReturnValue({ order: secondOrder })
    fromMock.mockReturnValueOnce({ select: () => ({ order: firstOrder }) })

    const listed = await listExpenses({ startDate: '2026-12-01', endDate: '2026-12-31' })
    expect(gteMock).toHaveBeenCalledWith('occurred_on', '2026-12-01')
    expect(lteMock).toHaveBeenCalledWith('occurred_on', '2026-12-31')
    expect(listed).toHaveLength(1)

    const createSingle = vi.fn().mockResolvedValue({
      data: { id: 'e2', type: 'income', bucket: null, amount_cents: 250000, note: 'Paycheck' },
      error: null,
    })
    fromMock.mockReturnValueOnce({
      insert: () => ({ select: () => ({ single: createSingle }) }),
    })
    const created = await createExpense({
      type: 'income',
      bucket: null,
      amount_cents: 250000,
      occurred_on: '2026-12-29',
      category_id: null,
      note: ' Paycheck ',
    })
    expect(created.id).toBe('e2')

    const updateSingle = vi.fn().mockResolvedValue({
      data: { id: 'e2', type: 'expense', bucket: 'fun', amount_cents: 750 },
      error: null,
    })
    fromMock.mockReturnValueOnce({
      update: () => ({ eq: () => ({ select: () => ({ single: updateSingle }) }) }),
    })
    const updated = await updateExpense('e2', {
      type: 'expense',
      bucket: 'fun',
      amount_cents: 750,
      occurred_on: '2026-12-29',
      category_id: 'c1',
      note: 'Latte',
    })
    expect(updated.amount_cents).toBe(750)

    const deleteEq = vi.fn().mockResolvedValue({ error: null })
    fromMock.mockReturnValueOnce({ delete: () => ({ eq: deleteEq }) })
    await expect(deleteExpense('e2')).resolves.toBeUndefined()
  })

  it('lists, saves, and deletes category budget snapshots', async () => {
    const orderMock = vi.fn().mockResolvedValue({
      data: [
        {
          id: 'b1',
          effective_month: '2026-12',
          category_budget_items: [{ category_id: 'c1', limit_cents: 10000 }],
        },
      ],
      error: null,
    })
    fromMock.mockReturnValueOnce({ select: () => ({ order: orderMock }) })

    const budgets = await listCategoryBudgets()
    expect(fromMock).toHaveBeenCalledWith('category_budgets')
    expect(budgets).toEqual([
      { id: 'b1', effective_month: '2026-12', limitsByCategoryId: { c1: 10000 } },
    ])

    const budgetSingle = vi.fn().mockResolvedValue({
      data: { id: 'b1', effective_month: '2026-12' },
      error: null,
    })
    fromMock.mockReturnValueOnce({
      upsert: () => ({ select: () => ({ single: budgetSingle }) }),
    })
    const itemsUpsert = vi.fn().mockResolvedValue({ error: null })
    fromMock.mockReturnValueOnce({ upsert: itemsUpsert })

    const saved = await saveCategoryBudgetSnapshot('2026-12', { c1: 10000, c2: 0 })
    expect(saved).toEqual({
      id: 'b1',
      effective_month: '2026-12',
      limitsByCategoryId: { c1: 10000, c2: 0 },
    })
    expect(itemsUpsert).toHaveBeenCalledWith(
      [
        { budget_id: 'b1', category_id: 'c1', limit_cents: 10000 },
        { budget_id: 'b1', category_id: 'c2', limit_cents: 0 },
      ],
      { onConflict: 'budget_id,category_id' },
    )

    const deleteEq = vi.fn().mockResolvedValue({ error: null })
    fromMock.mockReturnValueOnce({ delete: () => ({ eq: deleteEq }) })
    await expect(deleteCategoryBudgetSnapshot('b1')).resolves.toBeUndefined()
  })
})
