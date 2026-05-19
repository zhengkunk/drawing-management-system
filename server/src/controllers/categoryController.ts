import { Response } from 'express'
import { prisma } from '../utils/prisma'
import { AuthRequest } from '../middleware/auth'

export async function listCategories(req: AuthRequest, res: Response) {
  try {
    const categories = await prisma.category.findMany({
      include: {
        parentCategory: {
          select: { id: true, name: true },
        },
        _count: {
          select: { drawings: true },
        },
      },
      orderBy: { name: 'asc' },
    })

    return res.json({ categories })
  } catch (err) {
    console.error('List categories error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function getCategory(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        parentCategory: {
          select: { id: true, name: true },
        },
        childCategories: {
          select: { id: true, name: true },
        },
        _count: {
          select: { drawings: true },
        },
      },
    })

    if (!category) {
      return res.status(404).json({ error: 'Category not found' })
    }

    return res.json({ category })
  } catch (err) {
    console.error('Get category error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function createCategory(req: AuthRequest, res: Response) {
  try {
    const { name, description, parentCategoryId } = req.body

    if (!name) {
      return res.status(400).json({ error: 'Category name is required' })
    }

    const existingCategory = await prisma.category.findUnique({
      where: { name: name as string },
    })

    if (existingCategory) {
      return res.status(409).json({ error: 'Category name already exists' })
    }

    if (parentCategoryId) {
      const parent = await prisma.category.findUnique({
        where: { id: parentCategoryId as string },
      })

      if (!parent) {
        return res.status(400).json({ error: 'Parent category not found' })
      }
    }

    const category = await prisma.category.create({
      data: {
        name: name as string,
        description: (description as string) || null,
        parentCategoryId: (parentCategoryId as string) || null,
      },
      include: {
        parentCategory: {
          select: { id: true, name: true },
        },
      },
    })

    return res.status(201).json({ category })
  } catch (err) {
    console.error('Create category error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function updateCategory(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const { name, description, parentCategoryId } = req.body

    const category = await prisma.category.findUnique({
      where: { id },
    })

    if (!category) {
      return res.status(404).json({ error: 'Category not found' })
    }

    if (name) {
      const existingCategory = await prisma.category.findUnique({
        where: { name: name as string },
      })

      if (existingCategory && existingCategory.id !== id) {
        return res.status(409).json({ error: 'Category name already exists' })
      }
    }

    if (parentCategoryId) {
      if (parentCategoryId === id) {
        return res.status(400).json({ error: 'Category cannot be its own parent' })
      }

      const parent = await prisma.category.findUnique({
        where: { id: parentCategoryId as string },
      })

      if (!parent) {
        return res.status(400).json({ error: 'Parent category not found' })
      }
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: name as string }),
        ...(description !== undefined && { description: description as string }),
        ...(parentCategoryId !== undefined && { parentCategoryId: parentCategoryId as string }),
      },
      include: {
        parentCategory: {
          select: { id: true, name: true },
        },
      },
    })

    return res.json({ category: updatedCategory })
  } catch (err) {
    console.error('Update category error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function deleteCategory(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { drawings: true, childCategories: true },
        },
      },
    })

    if (!category) {
      return res.status(404).json({ error: 'Category not found' })
    }

    if (category._count.drawings > 0) {
      return res.status(400).json({ error: 'Cannot delete category that has drawings' })
    }

    if (category._count.childCategories > 0) {
      return res.status(400).json({ error: 'Cannot delete category that has child categories' })
    }

    await prisma.category.delete({
      where: { id },
    })

    return res.json({ message: 'Category deleted successfully' })
  } catch (err) {
    console.error('Delete category error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
