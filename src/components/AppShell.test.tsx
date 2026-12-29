import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/contexts/AuthContext'
import { AppShell } from './AppShell'

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}))

const useAuthMock = vi.mocked(useAuth)

describe('AppShell', () => {
  it('renders brand, user email, children, and triggers signOut', async () => {
    const user = userEvent.setup()
    const signOut = vi.fn().mockResolvedValue({ error: null })
    useAuthMock.mockReturnValue({
      user: { id: 'u1', email: 'me@example.com' } as never,
      session: {} as never,
      loading: false,
      signInWithEmail: vi.fn(),
      signUpWithEmail: vi.fn(),
      signInWithGoogle: vi.fn(),
      signOut,
    })

    render(
      <AppShell>
        <div>Workspace content</div>
      </AppShell>,
    )

    expect(screen.getByText('dibs')).toBeInTheDocument()
    expect(screen.getByText('me@example.com')).toBeInTheDocument()
    expect(screen.getByText('Workspace content')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /sign out/i }))
    expect(signOut).toHaveBeenCalledTimes(1)
  })
})
