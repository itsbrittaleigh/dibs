import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/contexts/AuthContext'
import { AppShell } from './AppShell'

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}))

const useAuthMock = vi.mocked(useAuth)

function mockAuth(overrides?: { avatar_url?: string; signOut?: () => Promise<{ error: string | null }> }) {
  const signOut = overrides?.signOut ?? vi.fn().mockResolvedValue({ error: null })
  useAuthMock.mockReturnValue({
    user: {
      id: 'u1',
      email: 'me@example.com',
      user_metadata: overrides?.avatar_url ? { avatar_url: overrides.avatar_url } : {},
    } as never,
    session: {} as never,
    loading: false,
    signInWithEmail: vi.fn(),
    signUpWithEmail: vi.fn(),
    signInWithGoogle: vi.fn(),
    signOut,
  })
  return { signOut }
}

describe('AppShell', () => {
  it('renders brand home link, Settings gear link, user dropdown menu, and triggers signOut', async () => {
    const user = userEvent.setup()
    const { signOut } = mockAuth()

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <div>Workspace content</div>
        </AppShell>
      </MemoryRouter>,
    )

    const brandLink = screen.getByRole('link', { name: /dibs/i })
    expect(brandLink).toHaveAttribute('href', '/')
    expect(brandLink).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('link', { name: 'Monthly' })).not.toBeInTheDocument()

    const settingsLink = screen.getByRole('link', { name: 'Settings' })
    expect(settingsLink).toHaveAttribute('href', '/settings')
    expect(settingsLink).not.toHaveAttribute('aria-current', 'page')

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByText('Workspace content')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'User menu' }))
    expect(screen.getByText('me@example.com')).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: /sign out/i }))
    expect(signOut).toHaveBeenCalledTimes(1)
  })

  it('marks Settings gear link active when on /settings', () => {
    mockAuth()

    render(
      <MemoryRouter initialEntries={['/settings']}>
        <AppShell>
          <div>Settings content</div>
        </AppShell>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /dibs/i })).not.toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')
  })

  it('renders profile avatar image and falls back to icon if image fails to load', () => {
    mockAuth({ avatar_url: 'https://example.com/avatar.png' })

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <div>Workspace content</div>
        </AppShell>
      </MemoryRouter>,
    )

    const img = screen.getByRole('img', { name: 'me@example.com' })
    expect(img).toHaveAttribute('src', 'https://example.com/avatar.png')

    fireEvent.error(img)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
