import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { login as apiLogin, register as apiRegister, logout as apiLogout, getMe as apiGetMe } from '../api/auth'
import type { User } from '../api/auth'

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (identifier: string, password: string) => Promise<User>
  register: (email: string, username: string, password: string, role?: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
}

const storedToken = typeof window !== 'undefined' ? localStorage.getItem('token') : null
const storedUser = typeof window !== 'undefined' ? localStorage.getItem('user') : null
let initialUser: User | null = null
if (storedToken && storedUser) {
  try { initialUser = JSON.parse(storedUser) } catch { initialUser = null }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(initialUser)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setLoading(false)
      return
    }

    apiGetMe()
      .then(({ user: freshUser }) => {
        localStorage.setItem('user', JSON.stringify(freshUser))
        setUser(freshUser)
      })
      .catch(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setUser(null)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  const login = useCallback(async (identifier: string, password: string): Promise<User> => {
    const data = await apiLogin(identifier, password)
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (email: string, username: string, password: string, role?: string) => {
    await apiRegister({ email, username, password, role })
  }, [])

  const logout = useCallback(() => {
    apiLogout()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading: false,
        login,
        register,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
