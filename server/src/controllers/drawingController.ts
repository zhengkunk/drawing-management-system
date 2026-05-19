import { Response } from 'express'
import path from 'path'
import { prisma } from '../utils/prisma'
import { AuthRequest } from '../middleware/auth'

const VALID_SORT_FIELDS = ['createdAt', 'updatedAt', 'title', 'drawingNumber'] as const
type SortField = typeof VALID_SORT_FIELDS[number]

export async function listDrawings(req: AuthRequest, res: Response) {
  try {
    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 10
    const sortBy = (req.query.sortBy as SortField) || 'createdAt'
    const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc'

    const drawingNumber = req.query.drawingNumber as string
    const categoryId = req.query.categoryId as string
    const keyword = req.query.keyword as string

    if (!VALID_SORT_FIELDS.includes(sortBy)) {
      return res.status(400).json({ error: `Invalid sortBy field. Valid fields: ${VALID_SORT_FIELDS.join(', ')}` })
    }

    if (sortOrder !== 'asc' && sortOrder !== 'desc') {
      return res.status(400).json({ error: 'sortOrder must be "asc" or "desc"' })
    }

    const skip = (page - 1) * limit

    const where: Record<string, unknown> = {}

    if (drawingNumber) {
      where.drawingNumber = drawingNumber
    }

    if (categoryId) {
      where.categoryId = categoryId
    }

    if (keyword) {
      where.OR = [
        { title: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
        { drawingNumber: { contains: keyword, mode: 'insensitive' } },
      ]
    }

    const [drawings, total] = await Promise.all([
      prisma.drawing.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          category: {
            select: { id: true, name: true },
          },
          currentVersion: {
            select: {
              id: true,
              versionNumber: true,
              fileName: true,
              fileSize: true,
              fileType: true,
              createdAt: true,
            },
          },
          createdBy: {
            select: { id: true, username: true, email: true },
          },
          _count: {
            select: { versions: true },
          },
        },
      }),
      prisma.drawing.count({ where }),
    ])

    const totalPages = Math.ceil(total / limit)

    return res.json({
      drawings,
      total,
      page,
      limit,
      totalPages,
    })
  } catch (err) {
    console.error('List drawings error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function createDrawing(req: AuthRequest, res: Response) {
  try {
    const file = req.file
    if (!file) {
      return res.status(400).json({ error: 'File is required' })
    }

    const { drawingNumber, title, description, categoryId } = req.body

    if (!drawingNumber || !title || !categoryId) {
      return res.status(400).json({ error: 'drawingNumber, title, and categoryId are required' })
    }

    const existingDrawing = await prisma.drawing.findUnique({
      where: { drawingNumber: drawingNumber as string },
    })

    if (existingDrawing) {
      return res.status(409).json({ error: 'Drawing number already exists' })
    }

    const category = await prisma.category.findUnique({
      where: { id: categoryId as string },
    })

    if (!category) {
      return res.status(400).json({ error: 'Category not found' })
    }

    const fileExtension = path.extname(file.originalname).toLowerCase().replace('.', '')
    const relativePath = path.relative(process.cwd(), file.path)

    const drawing = await prisma.$transaction(async (tx) => {
      const newDrawing = await tx.drawing.create({
        data: {
          drawingNumber: drawingNumber as string,
          title: title as string,
          description: (description as string) || null,
          categoryId: categoryId as string,
          createdById: req.user!.userId,
        },
      })

      const version = await tx.drawingVersion.create({
        data: {
          drawingId: newDrawing.id,
          versionNumber: 1,
          fileName: file.originalname,
          filePath: relativePath,
          fileSize: file.size,
          fileType: fileExtension,
          createdById: req.user!.userId,
        },
      })

      await tx.drawing.update({
        where: { id: newDrawing.id },
        data: { currentVersionId: version.id },
      })

      return tx.drawing.findUnique({
        where: { id: newDrawing.id },
        include: {
          currentVersion: true,
          category: true,
          createdBy: {
            select: { id: true, username: true, email: true },
          },
        },
      })
    })

    return res.status(201).json({ drawing })
  } catch (err) {
    console.error('Create drawing error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function getDrawing(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id

    const drawing = await prisma.drawing.findUnique({
      where: { id },
      include: {
        currentVersion: true,
        category: true,
        createdBy: {
          select: { id: true, username: true, email: true },
        },
        versions: {
          orderBy: { versionNumber: 'desc' },
          include: {
            createdBy: {
              select: { id: true, username: true },
            },
          },
        },
      },
    })

    if (!drawing) {
      return res.status(404).json({ error: 'Drawing not found' })
    }

    return res.json({ drawing })
  } catch (err) {
    console.error('Get drawing error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function updateDrawing(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const { title, description, categoryId } = req.body

    const drawing = await prisma.drawing.findUnique({
      where: { id },
    })

    if (!drawing) {
      return res.status(404).json({ error: 'Drawing not found' })
    }

    if (categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId as string },
      })

      if (!category) {
        return res.status(400).json({ error: 'Category not found' })
      }
    }

    const updatedDrawing = await prisma.drawing.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title as string }),
        ...(description !== undefined && { description: description as string }),
        ...(categoryId !== undefined && { categoryId: categoryId as string }),
      },
      include: {
        currentVersion: true,
        category: true,
        createdBy: {
          select: { id: true, username: true, email: true },
        },
      },
    })

    return res.json({ drawing: updatedDrawing })
  } catch (err) {
    console.error('Update drawing error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function deleteDrawing(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id

    const drawing = await prisma.drawing.findUnique({
      where: { id },
    })

    if (!drawing) {
      return res.status(404).json({ error: 'Drawing not found' })
    }

    await prisma.drawing.delete({
      where: { id },
    })

    return res.json({ message: 'Drawing deleted successfully' })
  } catch (err) {
    console.error('Delete drawing error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
