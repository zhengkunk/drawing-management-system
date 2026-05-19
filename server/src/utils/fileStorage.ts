import path from 'path'
import fs from 'fs'

export const ALLOWED_FILE_TYPES = ['dwg', 'dxf', 'pdf', 'jpg', 'jpeg', 'png', 'tiff', 'tif']
export const MAX_FILE_SIZE = 100 * 1024 * 1024

function getUploadDirectory(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return path.join(process.cwd(), 'uploads', String(year), month, day)
}

function ensureDirectoryExists(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true })
  }
}

function generateFileName(originalName: string, extension: string): string {
  const timestamp = Date.now()
  const uuid = crypto.randomUUID().replace(/-/g, '').slice(0, 8)
  const sanitizedName = originalName.replace(/[^a-zA-Z0-9_\u4e00-\u9fa5]/g, '_').slice(0, 50)
  return `${timestamp}_${uuid}_${sanitizedName}.${extension}`
}

export function getFilePathInDirectory(filePath: string): string {
  return path.join(getUploadDirectory(), filePath)
}

export { getUploadDirectory, ensureDirectoryExists, generateFileName }
