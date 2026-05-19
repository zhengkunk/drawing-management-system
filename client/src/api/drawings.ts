import { apiClient } from './client'

export interface Category {
  id: string
  name: string
  description?: string
}

export interface DrawingVersion {
  id: string
  versionNumber: number
  fileName: string
  filePath: string
  fileSize: number
  fileType: string
  changeDescription?: string
  createdAt: string
  createdBy: {
    id: string
    username: string
  }
}

export interface Drawing {
  id: string
  drawingNumber: string
  title: string
  description?: string
  categoryId: string
  category: Category
  currentVersionId?: string
  currentVersion?: DrawingVersion
  versions?: DrawingVersion[]
  createdById: string
  createdBy: {
    id: string
    username: string
    email: string
  }
  createdAt: string
  updatedAt: string
}

export interface DrawingUploadResponse {
  drawing: Drawing
}

export interface DrawingResponse {
  drawing: Drawing
}

export interface DrawingVersionResponse {
  version: DrawingVersion
}

export interface DrawingVersionsResponse {
  versions: DrawingVersion[]
}

export interface DrawingUpdateData {
  title?: string
  description?: string
  categoryId?: string
}

export interface DrawingListParams {
  page?: number
  limit?: number
  sortBy?: 'createdAt' | 'updatedAt' | 'title' | 'drawingNumber'
  sortOrder?: 'asc' | 'desc'
  drawingNumber?: string
  categoryId?: string
  keyword?: string
}

export interface DrawingListResponse {
  drawings: Drawing[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export async function getDrawings(params?: DrawingListParams): Promise<DrawingListResponse> {
  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.set('page', String(params.page))
  if (params?.limit) queryParams.set('limit', String(params.limit))
  if (params?.sortBy) queryParams.set('sortBy', params.sortBy)
  if (params?.sortOrder) queryParams.set('sortOrder', params.sortOrder)
  if (params?.drawingNumber) queryParams.set('drawingNumber', params.drawingNumber)
  if (params?.categoryId) queryParams.set('categoryId', params.categoryId)
  if (params?.keyword) queryParams.set('keyword', params.keyword)

  const response = await apiClient.get<DrawingListResponse>(`/drawings?${queryParams.toString()}`)
  return response.data
}

export interface VersionUploadResponse {
  version: DrawingVersion
}

export async function uploadDrawing(
  file: File,
  metadata: {
    drawingNumber: string
    title: string
    description?: string
    categoryId: string
  },
  onProgress?: (progress: number) => void,
): Promise<DrawingUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('drawingNumber', metadata.drawingNumber)
  formData.append('title', metadata.title)
  if (metadata.description) {
    formData.append('description', metadata.description)
  }
  formData.append('categoryId', metadata.categoryId)

  const response = await apiClient.post<DrawingUploadResponse>('/drawings', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        onProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total))
      }
    },
  })

  return response.data
}

export async function getDrawing(id: string): Promise<DrawingResponse> {
  const response = await apiClient.get<DrawingResponse>(`/drawings/${id}`)
  return response.data
}

export async function updateDrawing(
  id: string,
  data: DrawingUpdateData,
): Promise<DrawingResponse> {
  const response = await apiClient.put<DrawingResponse>(`/drawings/${id}`, data)
  return response.data
}

export async function deleteDrawing(id: string): Promise<{ message: string }> {
  const response = await apiClient.delete<{ message: string }>(`/drawings/${id}`)
  return response.data
}

export async function uploadVersion(
  drawingId: string,
  file: File,
  changeDescription?: string,
  onProgress?: (progress: number) => void,
): Promise<VersionUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)
  if (changeDescription) {
    formData.append('changeDescription', changeDescription)
  }

  const response = await apiClient.post<VersionUploadResponse>(
    `/drawings/${drawingId}/versions`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          onProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total))
        }
      },
    },
  )

  return response.data
}

export async function getDrawingVersions(drawingId: string): Promise<DrawingVersionsResponse> {
  const response = await apiClient.get<DrawingVersionsResponse>(`/drawings/${drawingId}/versions`)
  return response.data
}

export async function getDrawingVersion(
  drawingId: string,
  versionId: string,
): Promise<DrawingVersionResponse> {
  const response = await apiClient.get<DrawingVersionResponse>(
    `/drawings/${drawingId}/versions/${versionId}`,
  )
  return response.data
}

export async function downloadVersion(drawingId: string, versionId: string): Promise<Blob> {
  const response = await apiClient.get(
    `/drawings/${drawingId}/versions/${versionId}/download`,
    {
      responseType: 'blob',
    },
  )
  return response.data
}

export async function deleteVersion(
  drawingId: string,
  versionId: string,
): Promise<{ message: string }> {
  const response = await apiClient.delete<{ message: string }>(
    `/drawings/${drawingId}/versions/${versionId}`,
  )
  return response.data
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

export function getPreviewUrl(versionId: string): string {
  return `${API_URL}/files/preview/${versionId}`
}

export function getDownloadUrl(drawingId: string, versionId: string): string {
  return `${API_URL}/drawings/${drawingId}/versions/${versionId}/download`
}

export function getDrawingPreviewUrl(drawingId: string): string {
  return `${API_URL}/drawings/${drawingId}/preview`
}
