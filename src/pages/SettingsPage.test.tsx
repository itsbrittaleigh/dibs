import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as allocationsLib from '@/lib/allocations'
import * as categoriesLib from '@/lib/categories'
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
    expect(screen.getByText('Groceries')).toBeInTheDocument()
    expect(screen.getByText('UnusedCat')).toBeInTheDocument()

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
      expect(screen.getByText('Groceries')).toBeInTheDocument()
    })

    // Create new category
    const input = screen.getByLabelText('Add category name')
    await user.type(input, 'Dining')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() => {
      expect(screen.getByText('Dining')).toBeInTheDocument()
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
})
