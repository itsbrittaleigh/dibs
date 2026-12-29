import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppRoutes } from './App'
import { useAuth } from './contexts/AuthContext'

vi.mock('./contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: vi.fn(),
}))

vi.mock('./lib/expenses', () => ({
  listExpenses: vi.fn().mockResolvedValue([]),
  createExpense: vi.fn(),
  updateExpense: vi.fn(),
  deleteExpense: vi.fn(),
}))

vi.mock('./lib/categories', () => ({
  listCategories: vi.fn().mockResolvedValue([]),
  createCategory: vi.fn(),
  deleteCategory: vi.fn(),
}))

vi.mock('./lib/allocations', () => ({
  getBucketAllocations: vi.fn().mockResolvedValue({ needs: 50, fun: 30, future_you: 20 }),
  saveBucketAllocations: vi.fn(),
}))

const useAuthMock = vi.mocked(useAuth)

describe('App route guards', () => {
  it('redirects unauthenticated users from / to /login', () => {
    useAuthMock.mockReturnValue({
      user: null,
      session: null,
      loading: false,
      signInWithEmail: vi.fn(),
      signUpWithEmail: vi.fn(),
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(screen.getByText('Sign in to dibs')).toBeInTheDocument()
  })

  it('redirects authenticated users from /login to /', () => {
    useAuthMock.mockReturnValue({
      user: { id: 'u1', email: 'me@example.com' } as never,
      session: {} as never,
      loading: false,
      signInWithEmail: vi.fn(),
      signUpWithEmail: vi.fn(),
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: /add transaction/i })).toBeInTheDocument()
  })

  it('renders SettingsPage on /settings for authenticated users', async () => {
    useAuthMock.mockReturnValue({
      user: { id: 'u1', email: 'me@example.com' } as never,
      session: {} as never,
      loading: false,
      signInWithEmail: vi.fn(),
      signUpWithEmail: vi.fn(),
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
    })

    render(
      <MemoryRouter initialEntries={['/settings']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  })
})
