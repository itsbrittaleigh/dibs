import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as allocationsLib from '@/lib/allocations'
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
  deleteCategory: vi.fn(),
}))

vi.mock('@/lib/allocations', () => ({
  getBucketAllocations: vi.fn(),
  saveBucketAllocations: vi.fn(),
}))

// Radix Select polyfills for jsdom
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false
}
if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = () => {}
}
if (!Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = () => {}
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}

function currentMonthIso(day = '15'): string {
  const now = new Date()
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  return `${yyyy}-${mm}-${day}`
}

describe('ExpensesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(allocationsLib.getBucketAllocations).mockResolvedValue({
      needs: 50,
      fun: 30,
      future_you: 20,
    })
  })

  it('renders monthly benchmarks with zero-income dash, navigates months, and supports income/expense CRUD', async () => {
    const user = userEvent.setup()
    vi.mocked(expensesLib.listExpenses).mockResolvedValue([])
    vi.mocked(categoriesLib.listCategories).mockResolvedValue([
      { id: 'c1', user_id: 'u1', name: 'Groceries', created_at: '2026-01-01' },
      { id: 'c2', user_id: 'u1', name: 'Travel', created_at: '2026-01-01' },
    ])

    const txDate = currentMonthIso('15')
    vi.mocked(expensesLib.createExpense)
      .mockResolvedValueOnce({
        id: 'inc1',
        user_id: 'u1',
        category_id: null,
        type: 'income',
        bucket: null,
        amount_cents: 100_000,
        occurred_on: txDate,
        note: 'Paycheck',
        created_at: `${txDate}T10:00:00Z`,
        updated_at: `${txDate}T10:00:00Z`,
      })
      .mockResolvedValueOnce({
        id: 'exp1',
        user_id: 'u1',
        category_id: 'c1',
        type: 'expense',
        bucket: 'needs',
        amount_cents: 50_000,
        occurred_on: txDate,
        note: 'Weekly groceries',
        created_at: `${txDate}T12:00:00Z`,
        updated_at: `${txDate}T12:00:00Z`,
      })

    vi.mocked(expensesLib.updateExpense).mockResolvedValue({
      id: 'exp1',
      user_id: 'u1',
      category_id: 'c1',
      type: 'expense',
      bucket: 'needs',
      amount_cents: 40_000,
      occurred_on: txDate,
      note: 'Weekly groceries',
      created_at: `${txDate}T12:00:00Z`,
      updated_at: `${txDate}T12:05:00Z`,
    })
    vi.mocked(expensesLib.deleteExpense).mockResolvedValue(undefined)

    render(<ExpensesPage />)

    await waitFor(() => {
      expect(screen.getByText(/No transactions in/i)).toBeInTheDocument()
    })

    // Zero income shows "—" for bucket percentages
    expect(screen.getAllByText('—')).toHaveLength(3)

    // Navigate previous & next month
    await user.click(screen.getByRole('button', { name: 'Previous month' }))
    await waitFor(() => {
      expect(expensesLib.listExpenses).toHaveBeenCalledTimes(2)
    })
    await user.click(screen.getByRole('button', { name: 'Next month' }))
    await waitFor(() => {
      expect(expensesLib.listExpenses).toHaveBeenCalledTimes(3)
    })

    // Add unbucketed income ($1,000.00)
    await user.click(screen.getByRole('button', { name: /add transaction/i }))
    await user.click(screen.getByRole('button', { name: 'Income' }))
    await user.type(screen.getByLabelText('Amount (USD)'), '1000.00')
    await user.type(screen.getByLabelText('Note (optional)'), 'Paycheck')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))

    await waitFor(() => {
      expect(screen.getByText('+$1,000.00')).toBeInTheDocument()
    })

    // Try submitting expense without bucket -> validation error
    await user.click(screen.getByRole('button', { name: /add transaction/i }))
    await user.type(screen.getByLabelText('Amount (USD)'), '500.00')
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/select a bucket/i)

    // Select bucket = Needs, category = Groceries (independent)
    await user.click(screen.getByRole('combobox', { name: /Bucket/i }))
    await user.click(screen.getByRole('option', { name: 'Needs' }))
    await user.click(screen.getByRole('combobox', { name: /Category/i }))
    await user.click(screen.getByRole('option', { name: 'Groceries' }))
    await user.click(screen.getByRole('button', { name: 'Save transaction' }))

    await waitFor(() => {
      expect(screen.getByText('$500.00', { selector: 'span.font-semibold' })).toBeInTheDocument()
      expect(screen.getByText('100%')).toBeInTheDocument()
      expect(screen.getByText('+$500.00 under income')).toBeInTheDocument()
    })

    // Edit expense to $400.00
    await user.click(screen.getByRole('button', { name: 'Edit transaction $500.00' }))
    const amountField = screen.getByLabelText('Amount (USD)')
    await user.clear(amountField)
    await user.type(amountField, '400.00')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(screen.getByText('$400.00', { selector: 'span.font-semibold' })).toBeInTheDocument()
      expect(screen.getByText('+$600.00 under income')).toBeInTheDocument()
    })

    // Delete expense
    await user.click(screen.getByRole('button', { name: 'Delete transaction $400.00' }))
    await waitFor(() => {
      expect(screen.queryByText('$400.00', { selector: 'span.font-semibold' })).not.toBeInTheDocument()
    })
  })

  it('allows customizing bucket allocations and managing categories with in-use protection', async () => {
    const user = userEvent.setup()
    vi.mocked(expensesLib.listExpenses).mockResolvedValue([])
    vi.mocked(categoriesLib.listCategories).mockResolvedValue([
      { id: 'c1', user_id: 'u1', name: 'Groceries', created_at: '2026-01-01' },
      { id: 'c2', user_id: 'u1', name: 'UnusedCat', created_at: '2026-01-01' },
    ])
    vi.mocked(allocationsLib.saveBucketAllocations).mockResolvedValue({
      needs: 60,
      fun: 20,
      future_you: 20,
    })
    vi.mocked(categoriesLib.deleteCategory)
      .mockRejectedValueOnce(
        new Error('This category is used by existing transactions and cannot be deleted.'),
      )
      .mockResolvedValueOnce(undefined)

    render(<ExpensesPage />)

    await waitFor(() => {
      expect(screen.getByText('Target 50%')).toBeInTheDocument()
    })

    // Open Targets dialog & test validation + save
    await user.click(screen.getByRole('button', { name: /targets/i }))
    const needsInput = screen.getByLabelText('Needs (%)')
    const funInput = screen.getByLabelText('Fun (%)')
    await user.clear(needsInput)
    await user.type(needsInput, '60')
    await user.click(screen.getByRole('button', { name: 'Save targets' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/sum to 100%/i)

    await user.clear(funInput)
    await user.type(funInput, '20')
    await user.click(screen.getByRole('button', { name: 'Save targets' }))

    await waitFor(() => {
      expect(screen.getByText('Target 60%')).toBeInTheDocument()
    })

    // Open Categories dialog & test in-use block + unused delete
    await user.click(screen.getByRole('button', { name: /categories/i }))
    await user.click(screen.getByRole('button', { name: 'Delete category Groceries' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/used by existing transactions/i)
    })

    await user.click(screen.getByRole('button', { name: 'Delete category UnusedCat' }))
    await waitFor(() => {
      expect(screen.queryByText('UnusedCat')).not.toBeInTheDocument()
    })
  })

  it('orders transactions by most recent date at the top', async () => {
    const olderDate = currentMonthIso('05')
    const newerDate = currentMonthIso('20')

    vi.mocked(expensesLib.listExpenses).mockResolvedValue([
      {
        id: 'e-old',
        user_id: 'u1',
        category_id: null,
        type: 'income',
        bucket: null,
        amount_cents: 10_000,
        occurred_on: olderDate,
        note: 'Older',
        created_at: `${olderDate}T10:00:00Z`,
        updated_at: `${olderDate}T10:00:00Z`,
      },
      {
        id: 'e-new',
        user_id: 'u1',
        category_id: null,
        type: 'income',
        bucket: null,
        amount_cents: 20_000,
        occurred_on: newerDate,
        note: 'Newer',
        created_at: `${newerDate}T10:00:00Z`,
        updated_at: `${newerDate}T10:00:00Z`,
      },
    ])
    vi.mocked(categoriesLib.listCategories).mockResolvedValue([])

    render(<ExpensesPage />)

    await waitFor(() => {
      expect(screen.getByText('+$200.00')).toBeInTheDocument()
    })

    const amounts = screen
      .getAllByText(/^\+\$\d+\.\d{2}$/)
      .filter((el) => el.tagName === 'SPAN')
      .map((el) => el.textContent)
    expect(amounts).toEqual(['+$200.00', '+$100.00'])
  })
})
