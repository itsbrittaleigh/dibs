import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'

const {
  getSessionMock,
  onAuthStateChangeMock,
  signInWithPasswordMock,
  signUpMock,
  signInWithOAuthMock,
  signOutMock,
  unsubscribeMock,
} = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  onAuthStateChangeMock: vi.fn(),
  signInWithPasswordMock: vi.fn(),
  signUpMock: vi.fn(),
  signInWithOAuthMock: vi.fn(),
  signOutMock: vi.fn(),
  unsubscribeMock: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: getSessionMock,
      onAuthStateChange: onAuthStateChangeMock,
      signInWithPassword: signInWithPasswordMock,
      signUp: signUpMock,
      signInWithOAuth: signInWithOAuthMock,
      signOut: signOutMock,
    },
  },
}))

function TestConsumer() {
  const { user, loading, signInWithEmail, signUpWithEmail, signInWithGoogle, signOut } = useAuth()
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="email">{user?.email ?? 'none'}</span>
      <button onClick={() => signInWithEmail('a@b.com', 'secret123')}>SignIn</button>
      <button onClick={() => signUpWithEmail('a@b.com', 'secret123')}>SignUp</button>
      <button onClick={() => signInWithGoogle()}>Google</button>
      <button onClick={() => signOut()}>SignOut</button>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    onAuthStateChangeMock.mockReturnValue({
      data: { subscription: { unsubscribe: unsubscribeMock } },
    })
  })

  it('restores initial session and subscribes to auth state changes', async () => {
    getSessionMock.mockResolvedValue({
      data: { session: { user: { id: 'u1', email: 'me@example.com' } } },
    })

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false')
    })
    expect(screen.getByTestId('email')).toHaveTextContent('me@example.com')
    expect(onAuthStateChangeMock).toHaveBeenCalledTimes(1)
  })

  it('forwards email, Google OAuth, and signOut calls to Supabase', async () => {
    const user = userEvent.setup()
    getSessionMock.mockResolvedValue({ data: { session: null } })
    signInWithPasswordMock.mockResolvedValue({ error: null })
    signUpMock.mockResolvedValue({ data: { session: null }, error: null })
    signInWithOAuthMock.mockResolvedValue({ error: null })
    signOutMock.mockResolvedValue({ error: null })

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))

    await user.click(screen.getByRole('button', { name: 'SignIn' }))
    expect(signInWithPasswordMock).toHaveBeenCalledWith({ email: 'a@b.com', password: 'secret123' })

    await user.click(screen.getByRole('button', { name: 'SignUp' }))
    expect(signUpMock).toHaveBeenCalledWith({ email: 'a@b.com', password: 'secret123' })

    await user.click(screen.getByRole('button', { name: 'Google' }))
    expect(signInWithOAuthMock).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })

    await user.click(screen.getByRole('button', { name: 'SignOut' }))
    expect(signOutMock).toHaveBeenCalledTimes(1)
  })
})
