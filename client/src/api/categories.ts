import { apiClient } from './client'

export interface Category {
  id: string
  name: string
  description?: string
  parentCategoryId?: string
  parentCategory?: {
    id: string
    name: string
  }
  _count?: {
    drawings: number
  }
  createdAt: string
  updatedAt: string
}

export interface CategoryListResponse {
  categories: Category[]
}

export interface CategoryResponse {
  category: Category
}

export interface CreateCategoryData {
  name: string
  description?: string
  parentCategoryId?: string
}

export interface UpdateCategoryData {
  name?: string
  description?: string
  parentCategoryId?: string
}

export async function getCategories(): Promise<CategoryListResponse> {
  const response = await apiClient.get<CategoryListResponse>('/categories')
  return response.data
}

export async function createCategory(data: CreateCategoryData): Promise<CategoryResponse> {
  const response = await apiClient.post<CategoryResponse>('/categories', data)
  return response.data
}

export async function updateCategory(id: string, data: UpdateCategoryData): Promise<CategoryResponse> {
  const response = await apiClient.put<CategoryResponse>(`/categories/${id}`, data)
  return response.data
}

export async function deleteCategory(id: string): Promise<{ message: string }> {
  const response = await apiClient.delete<{ message: string }>(`/categories/${id}`)
  return response.data
}
