import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createCategory, listCategories } from './categories'
import { createExpense, deleteExpense, listExpenses, updateExpense } from './expenses'

const { fromMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: fromMock,
  },
}))

describe('categories & expenses services', () => {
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

  it('lists, creates, updates, and deletes expenses', async () => {
    const secondOrder = vi.fn().mockResolvedValue({
      data: [{ id: 'e1', amount_cents: 1250 }],
      error: null,
    })
    const firstOrder = vi.fn().mockReturnValue({ order: secondOrder })
    fromMock.mockReturnValueOnce({ select: () => ({ order: firstOrder }) })

    const listed = await listExpenses()
    expect(listed).toHaveLength(1)

    const createSingle = vi.fn().mockResolvedValue({
      data: { id: 'e2', amount_cents: 500, note: 'Coffee' },
      error: null,
    })
    fromMock.mockReturnValueOnce({
      insert: () => ({ select: () => ({ single: createSingle }) }),
    })
    const created = await createExpense({
      amount_cents: 500,
      occurred_on: '2026-12-29',
      category_id: null,
      note: ' Coffee ',
    })
    expect(created.id).toBe('e2')

    const updateSingle = vi.fn().mockResolvedValue({
      data: { id: 'e2', amount_cents: 750 },
      error: null,
    })
    fromMock.mockReturnValueOnce({
      update: () => ({ eq: () => ({ select: () => ({ single: updateSingle }) }) }),
    })
    const updated = await updateExpense('e2', {
      amount_cents: 750,
      occurred_on: '2026-12-29',
      category_id: null,
      note: 'Latte',
    })
    expect(updated.amount_cents).toBe(750)

    const deleteEq = vi.fn().mockResolvedValue({ error: null })
    fromMock.mockReturnValueOnce({ delete: () => ({ eq: deleteEq }) })
    await expect(deleteExpense('e2')).resolves.toBeUndefined()
  })
})
