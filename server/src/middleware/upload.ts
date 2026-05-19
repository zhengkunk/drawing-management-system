import multer from 'multer'
import path from 'path'
import { Request, Response, NextFunction } from 'express'
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE, getUploadDirectory, ensureDirectoryExists, generateFileName } from '../utils/fileStorage'

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    const uploadDir = getUploadDirectory()
    ensureDirectoryExists(uploadDir)
    cb(null, uploadDir)
  },
  filename: function (_req, file, cb) {
    const extension = path.extname(file.originalname).toLowerCase().replace('.', '')
    const uniqueName = generateFileName(file.originalname, extension)
    cb(null, uniqueName)
  },
})

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const extension = path.extname(file.originalname).toLowerCase().replace('.', '')

  if (!ALLOWED_FILE_TYPES.includes(extension)) {
    cb(new Error(`Unsupported file type: .${extension}. Allowed types: ${ALLOWED_FILE_TYPES.join(', ')}`))
    return
  }

  cb(null, true)
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
})

export function handleMulterError(err: Error, _req: Request, res: Response, next: NextFunction) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: `File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB` })
    }
    return res.status(400).json({ error: err.message })
  }

  if (err.message) {
    return res.status(400).json({ error: err.message })
  }

  next(err)
}
