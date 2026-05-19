import { apiClient } from './client'

export interface User {
  id: string
  email: string
  username: string
  role: 'ADMIN' | 'ENGINEER' | 'VIEWER'
  createdAt: string
  updatedAt: string
}

export interface UsersListParams {
  page?: number
  limit?: number
  search?: string
}

export interface UsersListResponse {
  users: User[]
  total: number
  page: number
  limit: number
}

export interface CreateUserData {
  email: string
  username: string
  password: string
  role: 'ADMIN' | 'ENGINEER' | 'VIEWER'
}

export interface UpdateUserData {
  email?: string
  username?: string
  password?: string
  role?: 'ADMIN' | 'ENGINEER' | 'VIEWER'
}

export async function getUsers(params?: UsersListParams): Promise<UsersListResponse> {
  const response = await apiClient.get<UsersListResponse>('/users', { params })
  return response.data
}

export async function getUser(id: string): Promise<{ user: User }> {
  const response = await apiClient.get<{ user: User }>(`/users/${id}`)
  return response.data
}

export async function createUser(data: CreateUserData): Promise<{ user: User }> {
  const response = await apiClient.post<{ user: User }>('/users', data)
  return response.data
}

export async function updateUser(id: string, data: UpdateUserData): Promise<{ user: User }> {
  const response = await apiClient.put<{ user: User }>(`/users/${id}`, data)
  return response.data
}

export async function updateUserRole(
  id: string,
  role: 'ADMIN' | 'ENGINEER' | 'VIEWER'
): Promise<{ user: User }> {
  const response = await apiClient.put<{ user: User }>(`/users/${id}/role`, { role })
  return response.data
}

export async function deleteUser(id: string): Promise<{ message: string }> {
  const response = await apiClient.delete<{ message: string }>(`/users/${id}`)
  return response.data
}
