import request from 'supertest'
import { describe, it, expect, afterAll, beforeAll } from 'vitest'
import { app } from '../src/app'
import {
  cleanupDatabase,
  createTestAdmin,
  createTestEngineer,
  createTestViewer,
  getToken,
  generateTestEmail,
  generateTestUsername,
} from './setup'

describe('Users API', () => {
  let adminToken: string
  let adminId: string
  let viewerToken: string
  let engineerId: string

  beforeAll(async () => {
    const admin = await createTestAdmin()
    adminToken = getToken(admin)
    adminId = admin.id

    const engineer = await createTestEngineer()
    engineerId = engineer.id

    const viewer = await createTestViewer()
    viewerToken = getToken(viewer)
  })

  afterAll(async () => {
    await cleanupDatabase()
  })

  describe('GET /api/users', () => {
    it('should list users as admin', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)

      expect(res.body).toHaveProperty('users')
      expect(res.body).toHaveProperty('total')
      expect(res.body).toHaveProperty('page')
      expect(res.body).toHaveProperty('limit')
      expect(Array.isArray(res.body.users)).toBe(true)
    })

    it('should support pagination', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ page: 1, limit: 2 })
        .expect(200)

      expect(res.body.users.length).toBeLessThanOrEqual(2)
      expect(res.body.page).toBe(1)
      expect(res.body.limit).toBe(2)
    })

    it('should support search by email or username', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ search: 'admin' })
        .expect(200)

      expect(res.body.users.length).toBeGreaterThanOrEqual(1)
    })

    it('should reject non-admin from listing users', async () => {
      await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403)
    })

    it('should reject unauthenticated requests', async () => {
      await request(app)
        .get('/api/users')
        .expect(401)
    })
  })

  describe('GET /api/users/:id', () => {
    it('should return a user by id as admin', async () => {
      const res = await request(app)
        .get(`/api/users/${engineerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)

      expect(res.body.user).toHaveProperty('id')
      expect(res.body.user.id).toBe(engineerId)
    })

    it('should not expose password hash', async () => {
      const res = await request(app)
        .get(`/api/users/${engineerId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)

      expect(res.body.user).not.toHaveProperty('passwordHash')
    })

    it('should return 404 for non-existent user', async () => {
      await request(app)
        .get('/api/users/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404)
    })
  })

  describe('POST /api/users', () => {
    it('should create a user as admin', async () => {
      const email = generateTestEmail()
      const username = generateTestUsername()

      const res = await request(app)
        .post('/api/users')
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
      expect(res.body.user.role).toBe('VIEWER')
    })

    it('should default to VIEWER role if not specified', async () => {
      const email = generateTestEmail()
      const username = generateTestUsername()

      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email,
          username,
          password: 'TestPass123!',
        })
        .expect(201)

      expect(res.body.user.role).toBe('VIEWER')
    })

    it('should reject invalid role', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: generateTestEmail(),
          username: generateTestUsername(),
          password: 'TestPass123!',
          role: 'INVALID',
        })
        .expect(400)
    })

    it('should reject viewer from creating users', async () => {
      await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          email: generateTestEmail(),
          username: generateTestUsername(),
          password: 'TestPass123!',
        })
        .expect(403)
    })
  })

  describe('PUT /api/users/:id', () => {
    let newUserId: string

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: generateTestEmail(),
          username: generateTestUsername(),
          password: 'TestPass123!',
          role: 'VIEWER',
        })

      newUserId = res.body.user.id
    })

    it('should update user info as admin', async () => {
      const newEmail = generateTestEmail()
      const res = await request(app)
        .put(`/api/users/${newUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: newEmail })
        .expect(200)

      expect(res.body.user.email).toBe(newEmail)
    })

    it('should update password', async () => {
      const res = await request(app)
        .put(`/api/users/${newUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ password: 'NewPass456!' })
        .expect(200)

      expect(res.body.user).toHaveProperty('id')
    })

    it('should reject duplicate email', async () => {
      const existingUser = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .then(r => r.body.users[0])

      const res = await request(app)
        .put(`/api/users/${newUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: existingUser.email })
        .expect(409)

      expect(res.body.error).toContain('already exists')
    })
  })

  describe('PUT /api/users/:id/role', () => {
    let newUserId: string

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: generateTestEmail(),
          username: generateTestUsername(),
          password: 'TestPass123!',
          role: 'VIEWER',
        })

      newUserId = res.body.user.id
    })

    it('should update user role as admin', async () => {
      const res = await request(app)
        .put(`/api/users/${newUserId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'ENGINEER' })
        .expect(200)

      expect(res.body.user.role).toBe('ENGINEER')
    })

    it('should reject invalid role', async () => {
      const res = await request(app)
        .put(`/api/users/${newUserId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'SUPERADMIN' })
        .expect(400)
    })

    it('should reject viewer from updating roles', async () => {
      await request(app)
        .put(`/api/users/${newUserId}/role`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ role: 'ADMIN' })
        .expect(403)
    })
  })

  describe('DELETE /api/users/:id', () => {
    let newUserId: string

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: generateTestEmail(),
          username: generateTestUsername(),
          password: 'TestPass123!',
          role: 'VIEWER',
        })

      newUserId = res.body.user.id
    })

    it('should delete user as admin', async () => {
      await request(app)
        .delete(`/api/users/${newUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)

      await request(app)
        .get(`/api/users/${newUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404)
    })

    it('should reject deleting own account', async () => {
      const res = await request(app)
        .delete(`/api/users/${adminId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400)

      expect(res.body.error).toContain('own account')
    })

    it('should reject viewer from deleting users', async () => {
      const engineer = await createTestEngineer()
      await request(app)
        .delete(`/api/users/${engineer.id}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403)
    })
  })
})
