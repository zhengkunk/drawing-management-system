import { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { prisma } from '../utils/prisma'
import { AuthRequest } from '../middleware/auth'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'
const JWT_EXPIRY = '24h'
const SALT_ROUNDS = 10

export async function register(req: AuthRequest, res: Response) {
  try {
    const { email, username, password, role } = req.body

    if (!email || !username || !password) {
      return res.status(400).json({ error: '邮箱、用户名和密码不能为空' })
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    })

    if (existingUser) {
      return res.status(409).json({ error: '邮箱或用户名已存在' })
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

    const userRole = role || 'VIEWER'
    if (!['ADMIN', 'ENGINEER', 'VIEWER'].includes(userRole)) {
      return res.status(400).json({ error: '角色无效，必须是 ADMIN、ENGINEER 或 VIEWER' })
    }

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
      },
    })

    return res.status(201).json({ user })
  } catch (err) {
    console.error('Register error:', err)
    return res.status(500).json({ error: '服务器内部错误' })
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { identifier, password } = req.body

    if (!identifier || !password) {
      return res.status(400).json({ error: '请输入用户名和密码' })
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    })

    if (!user) {
      return res.status(401).json({ error: '用户名不存在' })
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash)
    if (!validPassword) {
      return res.status(401).json({ error: '密码错误' })
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRY }
    )

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
      },
    })
  } catch (err) {
    console.error('Login error:', err)
    return res.status(500).json({ error: '服务器内部错误' })
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: '请先登录' })
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
      },
    })

    if (!user) {
      return res.status(404).json({ error: '用户不存在' })
    }

    return res.json({ user })
  } catch (err) {
    console.error('Get me error:', err)
    return res.status(500).json({ error: '服务器内部错误' })
  }
}
