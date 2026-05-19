import { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import { prisma } from '../utils/prisma'
import { AuthRequest } from '../middleware/auth'

const SALT_ROUNDS = 10

export async function listUsers(req: AuthRequest, res: Response) {
  try {
    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 10
    const search = req.query.search as string | undefined

    const skip = (page - 1) * limit

    const where: Record<string, unknown> = {}
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' as const } },
        { username: { contains: search, mode: 'insensitive' as const } },
      ]
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.user.count({ where }),
    ])

    return res.json({ users, total, page, limit })
  } catch (err) {
    console.error('List users error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function getUser(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    return res.json({ user })
  } catch (err) {
    console.error('Get user error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function createUser(req: AuthRequest, res: Response) {
  try {
    const { email, username, password, role } = req.body

    if (!email || !username || !password) {
      return res.status(400).json({ error: 'Email, username, and password are required' })
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    })

    if (existingUser) {
      return res.status(409).json({ error: 'Email or username already exists' })
    }

    const userRole = role || 'VIEWER'
    if (!['ADMIN', 'ENGINEER', 'VIEWER'].includes(userRole)) {
      return res.status(400).json({ error: 'Invalid role. Must be ADMIN, ENGINEER, or VIEWER' })
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

    const user = await prisma.user.create({
      data: {
        email,
        username,
        passwordHash,
        role: userRole as 'ADMIN' | 'ENGINEER' | 'VIEWER',
      },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return res.status(201).json({ user })
  } catch (err) {
    console.error('Create user error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function updateUser(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const { email, username, password, role } = req.body

    const existingUser = await prisma.user.findUnique({ where: { id } })
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' })
    }

    if (email || username) {
      const orConditions: Record<string, string>[] = []
      if (email) orConditions.push({ email })
      if (username) orConditions.push({ username })

      const duplicate = await prisma.user.findFirst({
        where: {
          id: { not: id },
          OR: orConditions,
        },
      })

      if (duplicate) {
        return res.status(409).json({ error: 'Email or username already exists' })
      }
    }

    if (role && !['ADMIN', 'ENGINEER', 'VIEWER'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be ADMIN, ENGINEER, or VIEWER' })
    }

    const updateData: Record<string, unknown> = {}
    if (email) updateData.email = email
    if (username) updateData.username = username
    if (password) {
      updateData.passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
    }
    if (role) {
      updateData.role = role
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return res.json({ user })
  } catch (err) {
    console.error('Update user error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function updateUserRole(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    const { role } = req.body

    if (!role || !['ADMIN', 'ENGINEER', 'VIEWER'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be ADMIN, ENGINEER, or VIEWER' })
    }

    const existingUser = await prisma.user.findUnique({ where: { id } })
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' })
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role: role as 'ADMIN' | 'ENGINEER' | 'VIEWER' },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return res.json({ user })
  } catch (err) {
    console.error('Update user role error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export async function deleteUser(req: AuthRequest, res: Response) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id

    if (req.user?.userId === id) {
      return res.status(400).json({ error: 'Cannot delete your own account' })
    }

    const existingUser = await prisma.user.findUnique({ where: { id } })
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' })
    }

    await prisma.user.delete({ where: { id } })

    return res.json({ message: 'User deleted successfully' })
  } catch (err) {
    console.error('Delete user error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
