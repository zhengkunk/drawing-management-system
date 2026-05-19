import { beforeAll, afterAll } from 'vitest'
import { prisma } from '../src/utils/prisma'

beforeAll(async () => {
  await prisma.$connect()
})

afterAll(async () => {
  await prisma.$disconnect()
})

export function generateTestEmail() {
  return `test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.com`
}

export function generateTestUsername() {
  return `testuser-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export async function createTestAdmin() {
  const email = generateTestEmail()
  const username = generateTestUsername()
  const bcrypt = await import('bcrypt')
  const passwordHash = await bcrypt.hash('TestPass123!', 10)
  return prisma.user.create({
    data: {
      email,
      username,
      passwordHash,
      role: 'ADMIN',
    },
  })
}

export async function createTestEngineer() {
  const email = generateTestEmail()
  const username = generateTestUsername()
  const bcrypt = await import('bcrypt')
  const passwordHash = await bcrypt.hash('TestPass123!', 10)
  return prisma.user.create({
    data: {
      email,
      username,
      passwordHash,
      role: 'ENGINEER',
    },
  })
}

export async function createTestViewer() {
  const email = generateTestEmail()
  const username = generateTestUsername()
  const bcrypt = await import('bcrypt')
  const passwordHash = await bcrypt.hash('TestPass123!', 10)
  return prisma.user.create({
    data: {
      email,
      username,
      passwordHash,
      role: 'VIEWER',
    },
  })
}

export function getToken(user: { id: string; role: string }): string {
  const jwt = require('jsonwebtoken')
  const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'
  return jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '1h' })
}

export async function createTestCategory(parentCategoryId?: string) {
  return prisma.category.create({
    data: {
      name: `Test Category ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: 'Test category',
      parentCategoryId: parentCategoryId || null,
    },
  })
}

export async function cleanupDatabase() {
  await prisma.drawingVersion.deleteMany({})
  await prisma.drawing.deleteMany({})
  await prisma.category.deleteMany({})
  await prisma.user.deleteMany({})
}
