import request from 'supertest'
import { describe, it, expect, afterAll, beforeAll } from 'vitest'
import { app } from '../src/app'
import { cleanupDatabase, createTestAdmin, getToken, generateTestEmail, generateTestUsername } from './setup'
import { prisma } from '../src/utils/prisma'

describe('Auth API', () => {
  let adminToken: string
  let adminUser: any

  beforeAll(async () => {
    adminUser = await createTestAdmin()
    adminToken = getToken(adminUser)
  })

  afterAll(async () => {
    await cleanupDatabase()
  })

  describe('POST /api/auth/register', () => {
    it('should register a new user when admin provides valid data', async () => {
      const email = generateTestEmail()
      const username = generateTestUsername()
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email,
          username,
          password: 'TestPass123!',
          role: 'VIEWER',
        })
        .expect(201)

      expect(res.body.user).toHaveProperty('id')
      expect(res.body.user.email).toBe(email)
      expect(res.body.user.username).toBe(username)
      expect(res.body.user.role).toBe('VIEWER')
    })

    it('should reject registration without required fields', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: 'test@test.com' })
        .expect(400)

      expect(res.body.error).toContain('required')
    })

    it('should reject duplicate email', async () => {
      const email = generateTestEmail()
      const username = generateTestUsername()
      await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email, username, password: 'TestPass123!', role: 'VIEWER' })
        .expect(201)

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email, username: 'differentuser', password: 'TestPass123!', role: 'VIEWER' })
        .expect(409)

      expect(res.body.error).toContain('already exists')
    })

    it('should reject invalid role', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: generateTestEmail(),
          username: generateTestUsername(),
          password: 'TestPass123!',
          role: 'INVALID',
        })
        .expect(400)

      expect(res.body.error).toContain('Invalid role')
    })

    it('should require admin token', async () => {
      const viewer = await prisma.user.create({
        data: {
          email: generateTestEmail(),
          username: generateTestUsername(),
          passwordHash: 'hashed',
          role: 'VIEWER',
        },
      })
      const viewerToken = getToken(viewer)

      await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          email: generateTestEmail(),
          username: generateTestUsername(),
          password: 'TestPass123!',
        })
        .expect(403)
    })
  })

  describe('POST /api/auth/login', () => {
    beforeAll(async () => {
      await prisma.user.create({
        data: {
          email: 'login@test.com',
          username: 'logintest',
          passwordHash: await (await import('bcrypt')).hash('TestPass123!', 10),
          role: 'ENGINEER',
        },
      })
    })

    it('should login with valid credentials using email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ identifier: 'login@test.com', password: 'TestPass123!' })
        .expect(200)

      expect(res.body).toHaveProperty('token')
      expect(res.body.user).toHaveProperty('id')
      expect(res.body.user.email).toBe('login@test.com')
      expect(res.body.user.role).toBe('ENGINEER')
    })

    it('should login with valid credentials using username', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ identifier: 'logintest', password: 'TestPass123!' })
        .expect(200)

      expect(res.body).toHaveProperty('token')
    })

    it('should reject invalid password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ identifier: 'login@test.com', password: 'WrongPass' })
        .expect(401)

      expect(res.body.error).toBe('Invalid credentials')
    })

    it('should reject non-existent user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ identifier: 'nonexistent@test.com', password: 'TestPass123!' })
        .expect(401)
    })

    it('should reject missing fields', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ identifier: 'login@test.com' })
        .expect(400)

      expect(res.body.error).toContain('required')
    })
  })

  describe('GET /api/auth/me', () => {
    it('should return current user with valid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)

      expect(res.body.user.id).toBe(adminUser.id)
      expect(res.body.user.email).toBe(adminUser.email)
      expect(res.body.user.role).toBe('ADMIN')
    })

    it('should reject request without token', async () => {
      await request(app)
        .get('/api/auth/me')
        .expect(401)
    })

    it('should reject request with invalid token', async () => {
      await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(403)
    })
  })
})
