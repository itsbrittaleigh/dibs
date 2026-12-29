import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/contexts/AuthContext'
import LoginPage from './LoginPage'
import SignupPage from './SignupPage'

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}))

const useAuthMock = vi.mocked(useAuth)

describe('Auth pages', () => {
  it('shows validation error and server error on LoginPage', async () => {
    const user = userEvent.setup()
    const signInWithEmail = vi.fn().mockResolvedValue({ error: 'Invalid login credentials' })
    const signInWithGoogle = vi.fn().mockResolvedValue({ error: null })

    useAuthMock.mockReturnValue({
      user: null,
      session: null,
      loading: false,
      signInWithEmail,
      signUpWithEmail: vi.fn(),
      signInWithGoogle,
      signOut: vi.fn(),
    })

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter both your email and password.')

    await user.type(screen.getByLabelText('Email'), 'me@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrongpass')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(signInWithEmail).toHaveBeenCalledWith('me@example.com', 'wrongpass')
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid login credentials')

    await user.click(screen.getByRole('button', { name: 'Continue with Google' }))
    expect(signInWithGoogle).toHaveBeenCalledTimes(1)
  })

  it('shows confirmation notice on SignupPage when email confirmation is required', async () => {
    const user = userEvent.setup()
    const signUpWithEmail = vi.fn().mockResolvedValue({ error: null, needsConfirmation: true })

    useAuthMock.mockReturnValue({
      user: null,
      session: null,
      loading: false,
      signInWithEmail: vi.fn(),
      signUpWithEmail,
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
    })

    render(
      <MemoryRouter>
        <SignupPage />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Email'), 'new@example.com')
    await user.type(screen.getByLabelText('Password'), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(signUpWithEmail).toHaveBeenCalledWith('new@example.com', 'secret123')
    expect(screen.getByRole('status')).toHaveTextContent('Check your email to confirm your account')
  })
})
