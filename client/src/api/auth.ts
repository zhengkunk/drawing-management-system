import { apiClient } from './client'

export interface User {
  id: string
  email: string
  username: string
  role: 'ADMIN' | 'ENGINEER' | 'VIEWER'
}

export interface LoginResponse {
  token: string
  user: User
}

export interface RegisterData {
  email: string
  username: string
  password: string
  role?: string
}

export async function login(identifier: string, password: string): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>('/auth/login', {
    identifier,
    password,
  })
  return response.data
}

export async function register(data: RegisterData): Promise<{ user: User }> {
  const response = await apiClient.post<{ user: User }>('/auth/register', data)
  return response.data
}

export async function getMe(): Promise<{ user: User }> {
  const response = await apiClient.get<{ user: User }>('/auth/me')
  return response.data
}

export function logout() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}
