import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as allocationsLib from '@/lib/allocations'
import { formatMonthKey, getCurrentMonthKey, shiftMonth } from '@/lib/budget'
import * as categoriesLib from '@/lib/categories'
import * as categoryBudgetsLib from '@/lib/categoryBudgets'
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

vi.mock('@/lib/categoryBudgets', () => ({
  listCategoryBudgets: vi.fn(),
  saveCategoryBudgetSnapshot: vi.fn(),
  deleteCategoryBudgetSnapshot: vi.fn(),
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
    vi.mocked(categoryBudgetsLib.listCategoryBudgets).mockResolvedValue([])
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

  it('omits Targets and Categories header buttons and supports inline category creation in transaction modal', async () => {
    const user = userEvent.setup()
    vi.mocked(expensesLib.listExpenses).mockResolvedValue([])
    vi.mocked(categoriesLib.listCategories).mockResolvedValue([
      { id: 'c1', user_id: 'u1', name: 'Groceries', created_at: '2026-01-01' },
    ])
    vi.mocked(categoriesLib.createCategory).mockResolvedValue({
      id: 'c2',
      user_id: 'u1',
      name: 'Subscriptions',
      created_at: '2026-01-02',
    })

    render(<ExpensesPage />)

    await waitFor(() => {
      expect(screen.getByText('Target 50%')).toBeInTheDocument()
    })

    expect(screen.queryByRole('button', { name: /^targets$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^categories$/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /add transaction/i }))
    await user.type(screen.getByLabelText('New category name'), 'Subscriptions')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() => {
      expect(categoriesLib.createCategory).toHaveBeenCalledWith('Subscriptions')
      expect(screen.getByRole('combobox', { name: /Category/i })).toHaveTextContent('Subscriptions')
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

  it('compares monthly net spend against effective-dated category budget snapshots and supports toggling', async () => {
    const user = userEvent.setup()
    const currentKey = getCurrentMonthKey()
    const prevKey = shiftMonth(currentKey, -1)
    const twoMonthsAgoKey = shiftMonth(currentKey, -2)
    const currentMonthStr = formatMonthKey(currentKey)
    const prevMonthStr = formatMonthKey(prevKey)
    const txDate = currentMonthIso('10')

    vi.mocked(categoriesLib.listCategories).mockResolvedValue([
      { id: 'ent', user_id: 'u1', name: 'Entertainment', created_at: '2026-01-01' },
      { id: 'groc', user_id: 'u1', name: 'Groceries', created_at: '2026-01-01' },
      { id: 'tv', user_id: 'u1', name: 'Television', created_at: '2026-01-01' },
      { id: 'trav', user_id: 'u1', name: 'Travel', created_at: '2026-01-01' },
    ])

    vi.mocked(categoryBudgetsLib.listCategoryBudgets).mockResolvedValue([
      {
        id: 'b-curr',
        effective_month: currentMonthStr,
        limitsByCategoryId: { ent: 10_000, groc: 50_000, tv: 0, trav: 0 },
      },
      {
        id: 'b-prev',
        effective_month: prevMonthStr,
        limitsByCategoryId: { ent: 20_000, groc: 50_000, tv: 0, trav: 0 },
      },
    ])

    vi.mocked(expensesLib.listExpenses)
      .mockResolvedValueOnce([
        {
          id: 'e1',
          user_id: 'u1',
          category_id: 'ent',
          type: 'expense',
          bucket: 'fun',
          amount_cents: 17_500,
          occurred_on: txDate,
          note: 'Concert',
          created_at: `${txDate}T10:00:00Z`,
          updated_at: `${txDate}T10:00:00Z`,
        },
        {
          id: 'e2',
          user_id: 'u1',
          category_id: 'groc',
          type: 'expense',
          bucket: 'needs',
          amount_cents: 45_000,
          occurred_on: txDate,
          note: 'Market',
          created_at: `${txDate}T11:00:00Z`,
          updated_at: `${txDate}T11:00:00Z`,
        },
        {
          id: 'e3',
          user_id: 'u1',
          category_id: 'groc',
          type: 'income',
          bucket: 'needs',
          amount_cents: 10_000,
          occurred_on: txDate,
          note: 'Roommate split',
          created_at: `${txDate}T12:00:00Z`,
          updated_at: `${txDate}T12:00:00Z`,
        },
        {
          id: 'e4',
          user_id: 'u1',
          category_id: 'trav',
          type: 'expense',
          bucket: 'fun',
          amount_cents: 12_000,
          occurred_on: txDate,
          note: 'Train',
          created_at: `${txDate}T13:00:00Z`,
          updated_at: `${txDate}T13:00:00Z`,
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 'e-prev',
          user_id: 'u1',
          category_id: 'ent',
          type: 'expense',
          bucket: 'fun',
          amount_cents: 17_500,
          occurred_on: `${prevMonthStr}-10`,
          note: 'Concert',
          created_at: `${prevMonthStr}-10T10:00:00Z`,
          updated_at: `${prevMonthStr}-10T10:00:00Z`,
        },
      ])
      .mockResolvedValueOnce([])

    render(<ExpensesPage />)

    // Current month uses currentMonthStr snapshot ($100 Entertainment -> $75.00 over)
    await waitFor(() => {
      expect(screen.getByText(`Effective ${currentMonthStr}`)).toBeInTheDocument()
    })
    expect(screen.getByText('$175.00 / $100.00')).toBeInTheDocument()
    expect(screen.getByText('$75.00 over')).toBeInTheDocument()
    // Groceries net spend: $450 - $100 = $350 / $500 -> $150.00 left
    expect(screen.getByText('$350.00 / $500.00')).toBeInTheDocument()
    expect(screen.getByText('$150.00 left')).toBeInTheDocument()
    // Travel ($0 budget, $120 spend) is surfaced; Television ($0 budget, $0 spend) is hidden
    expect(screen.getByText('$120.00 / $0.00')).toBeInTheDocument()
    expect(screen.queryByText('Television')).not.toBeInTheDocument()

    // Toggle collapse & expand
    const toggleBtn = screen.getByRole('button', { name: 'Toggle category budget comparison' })
    await user.click(toggleBtn)
    expect(screen.queryByText('$175.00 / $100.00')).not.toBeInTheDocument()
    await user.click(toggleBtn)
    expect(screen.getByText('$175.00 / $100.00')).toBeInTheDocument()

    // Navigate to previous month -> uses prevMonthStr snapshot ($200 Entertainment -> $25.00 left)
    await user.click(screen.getByRole('button', { name: 'Previous month' }))
    await waitFor(() => {
      expect(screen.getByText(`Effective ${prevMonthStr}`)).toBeInTheDocument()
    })
    expect(screen.getByText('$175.00 / $200.00')).toBeInTheDocument()
    expect(screen.getByText('$25.00 left')).toBeInTheDocument()

    // Navigate to two months ago (before any snapshot) -> no category budget comparison shown
    await user.click(screen.getByRole('button', { name: 'Previous month' }))
    await waitFor(() => {
      expect(screen.queryByText('Category budget')).not.toBeInTheDocument()
    })
    expect(formatMonthKey(twoMonthsAgoKey)).toBeDefined()
  })
})
