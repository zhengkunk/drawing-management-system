import { Response } from 'express'
import path from 'path'
import fs from 'fs'
import { prisma } from '../utils/prisma'
import { AuthRequest } from '../middleware/auth'

export async function createVersion(req: AuthRequest, res: Response) {
  try {
    const file = req.file
    if (!file) {
      return res.status(400).json({ error: 'File is required' })
    }

    const drawingId = Array.isArray(req.params.drawingId)
      ? req.params.drawingId[0]
      : req.params.drawingId

    const drawing = await prisma.drawing.findUnique({
      where: { id: drawingId },
      include: { versions: true },
    })

    if (!drawing) {
      return res.status(404).json({ error: 'Drawing not found' })
    }

    const changeDescription = (req.body.changeDescription as string) || undefined

    const maxVersionNumber = drawing.versions.reduce(
      (max, v) => Math.max(max, v.versionNumber),
      0
    )
    const newVersionNumber = maxVersionNumber + 1

    const fileExtension = path.extname(file.originalname).toLowerCase().replace('.', '')
    const relativePath = path.relative(process.cwd(), file.path)

    const version = await prisma.$transaction(async (tx) => {
      const newVersion = await tx.drawingVersion.create({
        data: {
          drawingId: drawing.id,
          versionNumber: newVersionNumber,
          fileName: file.originalname,
          filePath: relativePath,
          fileSize: file.size,
          fileType: fileExtension,
          changeDescription,
          createdById: req.user!.userId,
        },
      })

      await tx.drawing.update({
        where: { id: drawing.id },
        data: { currentVersionId: newVersion.id },
      })

      return tx.drawingVersion.findUnique({
        where: { id: newVersion.id },
        include: {
          createdBy: {
            select: { id: true, username: true },
          },
        },
      })
    })

    return res.status(201).json({ version })
  } catch (err) {
    console.error('Create version error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function listVersions(req: AuthRequest, res: Response) {
  try {
    const drawingId = Array.isArray(req.params.drawingId)
      ? req.params.drawingId[0]
      : req.params.drawingId

    const drawing = await prisma.drawing.findUnique({
      where: { id: drawingId },
    })

    if (!drawing) {
      return res.status(404).json({ error: 'Drawing not found' })
    }

    const versions = await prisma.drawingVersion.findMany({
      where: { drawingId },
      orderBy: { versionNumber: 'desc' },
      include: {
        createdBy: {
          select: { id: true, username: true },
        },
      },
    })

    return res.json({ versions })
  } catch (err) {
    console.error('List versions error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function getVersion(req: AuthRequest, res: Response) {
  try {
    const drawingId = Array.isArray(req.params.drawingId)
      ? req.params.drawingId[0]
      : req.params.drawingId
    const versionId = Array.isArray(req.params.versionId)
      ? req.params.versionId[0]
      : req.params.versionId

    const drawing = await prisma.drawing.findUnique({
      where: { id: drawingId },
    })

    if (!drawing) {
      return res.status(404).json({ error: 'Drawing not found' })
    }

    const version = await prisma.drawingVersion.findUnique({
      where: { id: versionId },
      include: {
        createdBy: {
          select: { id: true, username: true },
        },
      },
    })

    if (!version || version.drawingId !== drawingId) {
      return res.status(404).json({ error: 'Version not found' })
    }

    return res.json({ version })
  } catch (err) {
    console.error('Get version error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function downloadVersion(req: AuthRequest, res: Response) {
  try {
    const drawingId = Array.isArray(req.params.drawingId)
      ? req.params.drawingId[0]
      : req.params.drawingId
    const versionId = Array.isArray(req.params.versionId)
      ? req.params.versionId[0]
      : req.params.versionId

    const version = await prisma.drawingVersion.findUnique({
      where: { id: versionId },
    })

    if (!version || version.drawingId !== drawingId) {
      return res.status(404).json({ error: 'Version not found' })
    }

    const filePath = path.join(process.cwd(), version.filePath)

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Version file not found on disk' })
    }

    res.download(filePath, version.fileName)
  } catch (err) {
    console.error('Download version error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function deleteVersion(req: AuthRequest, res: Response) {
  try {
    const drawingId = Array.isArray(req.params.drawingId)
      ? req.params.drawingId[0]
      : req.params.drawingId
    const versionId = Array.isArray(req.params.versionId)
      ? req.params.versionId[0]
      : req.params.versionId

    const drawing = await prisma.drawing.findUnique({
      where: { id: drawingId },
      include: { currentVersion: true },
    })

    if (!drawing) {
      return res.status(404).json({ error: 'Drawing not found' })
    }

    const version = await prisma.drawingVersion.findUnique({
      where: { id: versionId },
    })

    if (!version || version.drawingId !== drawingId) {
      return res.status(404).json({ error: 'Version not found' })
    }

    if (drawing.currentVersionId === versionId) {
      return res.status(400).json({ error: 'Cannot delete the current version' })
    }

    const versionCount = await prisma.drawingVersion.count({
      where: { drawingId },
    })

    if (versionCount <= 1) {
      return res.status(400).json({ error: 'Cannot delete the only version' })
    }

    const filePath = path.join(process.cwd(), version.filePath)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }

    await prisma.drawingVersion.delete({
      where: { id: versionId },
    })

    return res.json({ message: 'Version deleted successfully' })
  } catch (err) {
    console.error('Delete version error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
