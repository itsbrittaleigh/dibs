import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as categoriesLib from '@/lib/categories'
import * as expensesLib from '@/lib/expenses'
import ExpensesPage from './ExpensesPage'

vi.mock('@/lib/expenses', () => ({
  listExpenses: vi.fn(),
  createExpense: vi.fn(),
  updateExpense: vi.fn(),
  deleteExpense: vi.fn(),
}))

vi.mock('@/lib/categories', () => ({
  listCategories: vi.fn(),
  createCategory: vi.fn(),
}))

describe('ExpensesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders empty state and allows adding, editing, and deleting an expense', async () => {
    const user = userEvent.setup()
    vi.mocked(expensesLib.listExpenses).mockResolvedValue([])
    vi.mocked(categoriesLib.listCategories).mockResolvedValue([])
    vi.mocked(expensesLib.createExpense).mockResolvedValue({
      id: 'e1',
      user_id: 'u1',
      category_id: null,
      amount_cents: 1250,
      occurred_on: '2026-12-29',
      note: 'Lunch',
      created_at: '2026-12-29T12:00:00Z',
      updated_at: '2026-12-29T12:00:00Z',
    })
    vi.mocked(expensesLib.updateExpense).mockResolvedValue({
      id: 'e1',
      user_id: 'u1',
      category_id: null,
      amount_cents: 1500,
      occurred_on: '2026-12-29',
      note: 'Lunch updated',
      created_at: '2026-12-29T12:00:00Z',
      updated_at: '2026-12-29T12:05:00Z',
    })
    vi.mocked(expensesLib.deleteExpense).mockResolvedValue(undefined)

    render(<ExpensesPage />)

    await waitFor(() => {
      expect(screen.getByText(/No expenses yet/i)).toBeInTheDocument()
    })

    // Add expense
    await user.click(screen.getByRole('button', { name: /add expense/i }))
    await user.type(screen.getByLabelText('Amount (USD)'), '12.50')
    await user.type(screen.getByLabelText('Note (optional)'), 'Lunch')
    await user.click(screen.getByRole('button', { name: 'Save expense' }))

    await waitFor(() => {
      expect(screen.getByText('$12.50', { selector: 'span.font-semibold' })).toBeInTheDocument()
    })

    // Edit expense
    await user.click(screen.getByRole('button', { name: 'Edit expense $12.50' }))
    const amountField = screen.getByLabelText('Amount (USD)')
    await user.clear(amountField)
    await user.type(amountField, '15.00')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(screen.getByText('$15.00', { selector: 'span.font-semibold' })).toBeInTheDocument()
    })

    // Delete expense
    await user.click(screen.getByRole('button', { name: 'Delete expense $15.00' }))
    await waitFor(() => {
      expect(screen.getByText(/No expenses yet/i)).toBeInTheDocument()
    })
  })
})
