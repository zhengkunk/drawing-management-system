import { Response } from 'express'
import path from 'path'
import fs from 'fs'
import { prisma } from '../utils/prisma'
import { AuthRequest } from '../middleware/auth'

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'tiff', 'tif', 'bmp', 'gif', 'webp']
const PDF_EXTENSIONS = ['pdf']
const CAD_EXTENSIONS = ['dwg', 'dxf']

const MIME_TYPE_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  tiff: 'image/tiff',
  tif: 'image/tiff',
  bmp: 'image/bmp',
  gif: 'image/gif',
  webp: 'image/webp',
  pdf: 'application/pdf',
}

function getFileCategory(fileType: string): 'image' | 'pdf' | 'cad' | 'other' {
  const ext = fileType.toLowerCase()
  if (IMAGE_EXTENSIONS.includes(ext)) return 'image'
  if (PDF_EXTENSIONS.includes(ext)) return 'pdf'
  if (CAD_EXTENSIONS.includes(ext)) return 'cad'
  return 'other'
}

export async function previewDrawing(req: AuthRequest, res: Response) {
  try {
    const drawingId = Array.isArray(req.params.drawingId)
      ? req.params.drawingId[0]
      : req.params.drawingId

    const drawing = await prisma.drawing.findUnique({
      where: { id: drawingId },
      include: { currentVersion: true },
    })

    if (!drawing) {
      return res.status(404).json({ error: 'Drawing not found' })
    }

    if (!drawing.currentVersion) {
      return res.status(404).json({ error: 'No version available for preview' })
    }

    const version = drawing.currentVersion
    const fileCategory = getFileCategory(version.fileType)

    return res.json({
      versionId: version.id,
      fileName: version.fileName,
      fileType: version.fileType,
      fileSize: version.fileSize,
      fileCategory,
      previewUrl: `/api/files/preview/${version.id}`,
      previewAvailable: fileCategory !== 'cad',
    })
  } catch (err) {
    console.error('Preview drawing error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function previewFile(req: AuthRequest, res: Response) {
  try {
    const versionId = Array.isArray(req.params.versionId)
      ? req.params.versionId[0]
      : req.params.versionId

    const version = await prisma.drawingVersion.findUnique({
      where: { id: versionId },
      include: { drawing: true },
    })

    if (!version) {
      return res.status(404).json({ error: 'Version not found' })
    }

    const filePath = path.join(process.cwd(), version.filePath)

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found on disk' })
    }

    const fileCategory = getFileCategory(version.fileType)

    if (fileCategory === 'cad') {
      return res.json({
        previewAvailable: false,
        message: 'Preview not available for CAD files. Please download to view.',
        downloadUrl: `/api/drawings/${version.drawingId}/versions/${version.id}/download`,
        fileName: version.fileName,
        fileType: version.fileType,
      })
    }

    const mimeType = MIME_TYPE_MAP[version.fileType.toLowerCase()] || 'application/octet-stream'

    const stat = fs.statSync(filePath)

    res.setHeader('Content-Type', mimeType)
    res.setHeader('Content-Length', stat.size)
    res.setHeader('Cache-Control', 'public, max-age=3600')

    return res.sendFile(filePath)
  } catch (err) {
    console.error('Preview file error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
