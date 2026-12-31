import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as allocationsLib from '@/lib/allocations'
import * as categoriesLib from '@/lib/categories'
import * as categoryBudgetsLib from '@/lib/categoryBudgets'
import SettingsPage from './SettingsPage'

vi.mock('@/lib/allocations', () => ({
  getBucketAllocations: vi.fn(),
  saveBucketAllocations: vi.fn(),
}))

vi.mock('@/lib/categories', () => ({
  listCategories: vi.fn(),
  createCategory: vi.fn(),
  deleteCategory: vi.fn(),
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

describe('SettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(allocationsLib.getBucketAllocations).mockResolvedValue({
      needs: 50,
      fun: 30,
      future_you: 20,
    })
    vi.mocked(categoriesLib.listCategories).mockResolvedValue([
      { id: 'c1', user_id: 'u1', name: 'Groceries', created_at: '2026-01-01' },
      { id: 'c2', user_id: 'u1', name: 'UnusedCat', created_at: '2026-01-01' },
    ])
    vi.mocked(categoryBudgetsLib.listCategoryBudgets).mockResolvedValue([])
  })

  it('loads targets and categories, validates target sum, and saves updated targets', async () => {
    const user = userEvent.setup()
    vi.mocked(allocationsLib.saveBucketAllocations).mockResolvedValue({
      needs: 60,
      fun: 20,
      future_you: 20,
    })

    render(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByLabelText('Needs (%)')).toHaveValue(50)
    })
    expect(
      screen.getByRole('button', { name: 'Bucket target allocations' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByLabelText('Add category name')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Effective month')).not.toBeInTheDocument()

    const needsInput = screen.getByLabelText('Needs (%)')
    const funInput = screen.getByLabelText('Fun (%)')
    await user.clear(needsInput)
    await user.type(needsInput, '60')
    await user.click(screen.getByRole('button', { name: 'Save targets' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/sum to 100%/i)
    expect(allocationsLib.saveBucketAllocations).not.toHaveBeenCalled()

    await user.clear(funInput)
    await user.type(funInput, '20')
    await user.click(screen.getByRole('button', { name: 'Save targets' }))

    await waitFor(() => {
      expect(allocationsLib.saveBucketAllocations).toHaveBeenCalledWith({
        needs: 60,
        fun: 20,
        future_you: 20,
      })
      expect(screen.getByRole('status')).toHaveTextContent('Targets saved.')
    })
  })

  it('supports creating categories, handling duplicate errors, and protecting in-use categories from deletion', async () => {
    const user = userEvent.setup()
    vi.mocked(categoriesLib.createCategory)
      .mockResolvedValueOnce({
        id: 'c3',
        user_id: 'u1',
        name: 'Dining',
        created_at: '2026-01-02',
      })
      .mockRejectedValueOnce(new Error('You already have a category with that name.'))
    vi.mocked(categoriesLib.deleteCategory)
      .mockRejectedValueOnce(
        new Error('This category is used by existing transactions and cannot be deleted.'),
      )
      .mockResolvedValueOnce(undefined)

    render(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByLabelText('Needs (%)')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: 'Categories' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Delete category Groceries' })).toBeInTheDocument()
    })

    // Create new category
    const input = screen.getByLabelText('Add category name')
    await user.type(input, 'Dining')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Delete category Dining' })).toBeInTheDocument()
    })

    // Duplicate category error
    await user.type(input, 'Dining')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/already have a category/i)
    })

    // In-use category deletion blocked
    await user.click(screen.getByRole('button', { name: 'Delete category Groceries' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/used by existing transactions/i)
    })

    // Unused category deleted
    await user.click(screen.getByRole('button', { name: 'Delete category UnusedCat' }))
    await waitFor(() => {
      expect(screen.queryByText('UnusedCat')).not.toBeInTheDocument()
    })
  })

  it('prefills category budgets from active snapshot, validates, saves, and deletes snapshots', async () => {
    const user = userEvent.setup()
    vi.mocked(categoryBudgetsLib.listCategoryBudgets).mockResolvedValue([
      {
        id: 'b1',
        effective_month: '2026-10',
        limitsByCategoryId: { c1: 50000, c2: 0 },
      },
    ])
    vi.mocked(categoryBudgetsLib.saveCategoryBudgetSnapshot).mockResolvedValue({
      id: 'b2',
      effective_month: '2026-12',
      limitsByCategoryId: { c1: 60000, c2: 0 },
    })
    vi.mocked(categoryBudgetsLib.deleteCategoryBudgetSnapshot).mockResolvedValue(undefined)

    render(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByLabelText('Needs (%)')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: 'Category budgets' }))

    await waitFor(() => {
      expect(screen.getByLabelText('Groceries')).toHaveValue('500.00')
    })

    await user.click(screen.getByRole('combobox', { name: 'Effective month' }))
    await user.click(screen.getByRole('option', { name: 'December' }))
    await user.click(screen.getByRole('combobox', { name: 'Effective year' }))
    await user.click(screen.getByRole('option', { name: '2026' }))

    const groceriesInput = screen.getByLabelText('Groceries')
    await user.clear(groceriesInput)
    await user.type(groceriesInput, '-10')
    await user.click(screen.getByRole('button', { name: 'Save budget' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/valid non-negative/i)
    expect(categoryBudgetsLib.saveCategoryBudgetSnapshot).not.toHaveBeenCalled()

    await user.clear(groceriesInput)
    await user.type(groceriesInput, '600')
    await user.click(screen.getByRole('button', { name: 'Save budget' }))

    await waitFor(() => {
      expect(categoryBudgetsLib.saveCategoryBudgetSnapshot).toHaveBeenCalledWith('2026-12', {
        c1: 60000,
        c2: 0,
      })
      expect(screen.getByRole('status')).toHaveTextContent('Budget snapshot saved.')
      expect(screen.getByText('Effective 2026-12')).toBeInTheDocument()
    })

    // View past 2026-10 snapshot inline without changing the 2026-12 editor
    await user.click(screen.getByRole('button', { name: 'View budget snapshot 2026-10' }))
    expect(screen.getByText('$500.00')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Effective month' })).toHaveTextContent('December')
    expect(screen.getByRole('combobox', { name: 'Effective year' })).toHaveTextContent('2026')

    await user.click(screen.getByRole('button', { name: 'Hide budget snapshot 2026-10' }))
    expect(screen.queryByText('$500.00')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete budget snapshot 2026-12' }))
    await waitFor(() => {
      expect(categoryBudgetsLib.deleteCategoryBudgetSnapshot).toHaveBeenCalledWith('b2')
      expect(screen.queryByText('Effective 2026-12')).not.toBeInTheDocument()
    })
  })

  it('renders two-column skeleton and status announcement while loading settings', () => {
    vi.mocked(allocationsLib.getBucketAllocations).mockReturnValue(new Promise(() => {}))
    vi.mocked(categoriesLib.listCategories).mockReturnValue(new Promise(() => {}))
    vi.mocked(categoryBudgetsLib.listCategoryBudgets).mockReturnValue(new Promise(() => {}))

    render(<SettingsPage />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading settings...')
    expect(screen.getByTestId('settings-skeleton')).toBeInTheDocument()
  })
})
