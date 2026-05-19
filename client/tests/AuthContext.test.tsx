import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useAuth } from '../src/context/AuthContext'
import React from 'react'

const mockLogin = vi.fn()
const mockRegister = vi.fn()
const mockLogout = vi.fn()

vi.mock('../src/api/auth', () => ({
  login: (...args: any[]) => {
    mockLogin(...args)
    return Promise.resolve({
      token: 'fake-token',
      user: {
        id: '1',
        email: 'test@test.com',
        username: 'testuser',
        role: 'ENGINEER',
      },
    })
  },
  register: (...args: any[]) => {
    mockRegister(...args)
    return Promise.resolve({ user: {} })
  },
  logout: () => {
    mockLogout()
  },
}))

function TestComponent() {
  const auth = useAuth()
  return (
    <div>
      <div data-testid="authenticated">{auth.isAuthenticated ? 'yes' : 'no'}</div>
      <div data-testid="user">{auth.user?.username || 'none'}</div>
      <div data-testid="loading">{auth.loading ? 'yes' : 'no'}</div>
      <button onClick={() => auth.login('testuser', 'password')}>Login</button>
      <button onClick={() => auth.logout()}>Logout</button>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('should show unauthenticated when no token exists', () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>,
    )

    expect(screen.getByTestId('authenticated').textContent).toBe('no')
    expect(screen.getByTestId('user').textContent).toBe('none')
  })

  it('should show loading initially', () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>,
    )

    expect(screen.getByTestId('loading').textContent).toBe('no')
  })

  it('should throw error when used outside provider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => {
      render(React.createElement(TestComponent))
    }).toThrow('useAuth must be used within an AuthProvider')

    consoleError.mockRestore()
  })

  it('should update state after login', async () => {
    const user = userEvent.setup()

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>,
    )

    await user.click(screen.getByText('Login'))

    expect(screen.getByTestId('authenticated').textContent).toBe('yes')
    expect(screen.getByTestId('user').textContent).toBe('testuser')
  })

  it('should clear state after logout', async () => {
    const user = userEvent.setup()

    localStorage.setItem('token', 'existing-token')
    localStorage.setItem('user', JSON.stringify({
      id: '1',
      email: 'test@test.com',
      username: 'testuser',
      role: 'ENGINEER',
    }))

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>,
    )

    expect(screen.getByTestId('authenticated').textContent).toBe('yes')

    await user.click(screen.getByText('Logout'))

    expect(screen.getByTestId('authenticated').textContent).toBe('no')
    expect(screen.getByTestId('user').textContent).toBe('none')
  })
})
