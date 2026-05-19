import request from 'supertest'
import { describe, it, expect, afterAll, beforeAll } from 'vitest'
import { app } from '../src/app'
import {
  cleanupDatabase,
  createTestAdmin,
  createTestEngineer,
  createTestViewer,
  createTestCategory,
  getToken,
} from './setup'
import { prisma } from '../src/utils/prisma'
import path from 'path'
import fs from 'fs'

describe('Drawings API', () => {
  let adminToken: string
  let engineerToken: string
  let viewerToken: string
  let category: any
  let testFilePath: string

  beforeAll(async () => {
    await createTestAdmin()
    const engineer = await createTestEngineer()
    const viewer = await createTestViewer()
    adminToken = getToken({ id: '', role: 'ADMIN' })
    engineerToken = getToken(engineer)
    viewerToken = getToken(viewer)

    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } })
    adminToken = getToken(admin!)

    category = await createTestCategory()

    testFilePath = path.join(__dirname, 'fixtures', 'test-drawing.pdf')
    const fixturesDir = path.dirname(testFilePath)
    if (!fs.existsSync(fixturesDir)) {
      fs.mkdirSync(fixturesDir, { recursive: true })
    }
    fs.writeFileSync(testFilePath, '%PDF-1.4 fake pdf content')
  })

  afterAll(async () => {
    await cleanupDatabase()
    if (fs.existsSync(testFilePath)) {
      fs.unlinkSync(testFilePath)
    }
    const uploadsDir = path.join(process.cwd(), 'uploads')
    if (fs.existsSync(uploadsDir)) {
      fs.rmSync(uploadsDir, { recursive: true, force: true })
    }
  })

  describe('POST /api/drawings', () => {
    it('should create a drawing with file upload as engineer', async () => {
      const res = await request(app)
        .post('/api/drawings')
        .set('Authorization', `Bearer ${engineerToken}`)
        .field('drawingNumber', 'DWG-001')
        .field('title', 'Test Drawing')
        .field('description', 'A test drawing')
        .field('categoryId', category.id)
        .attach('file', testFilePath)
        .expect(201)

      expect(res.body.drawing).toHaveProperty('id')
      expect(res.body.drawing.drawingNumber).toBe('DWG-001')
      expect(res.body.drawing.title).toBe('Test Drawing')
      expect(res.body.drawing.category.id).toBe(category.id)
      expect(res.body.drawing.currentVersion).toBeDefined()
    })

    it('should reject duplicate drawing number', async () => {
      const res = await request(app)
        .post('/api/drawings')
        .set('Authorization', `Bearer ${engineerToken}`)
        .field('drawingNumber', 'DWG-001')
        .field('title', 'Another Drawing')
        .field('categoryId', category.id)
        .attach('file', testFilePath)
        .expect(409)

      expect(res.body.error).toContain('already exists')
    })

    it('should reject missing required fields', async () => {
      const res = await request(app)
        .post('/api/drawings')
        .set('Authorization', `Bearer ${engineerToken}`)
        .field('title', 'No Number')
        .field('categoryId', category.id)
        .attach('file', testFilePath)
        .expect(400)

      expect(res.body.error).toContain('required')
    })

    it('should reject viewer from creating drawings', async () => {
      await request(app)
        .post('/api/drawings')
        .set('Authorization', `Bearer ${viewerToken}`)
        .field('drawingNumber', 'DWG-002')
        .field('title', 'Viewer Attempt')
        .field('categoryId', category.id)
        .attach('file', testFilePath)
        .expect(403)
    })

    it('should reject request without file', async () => {
      const res = await request(app)
        .post('/api/drawings')
        .set('Authorization', `Bearer ${engineerToken}`)
        .field('drawingNumber', 'DWG-003')
        .field('title', 'No File')
        .field('categoryId', category.id)
        .expect(400)

      expect(res.body.error).toContain('File is required')
    })

    it('should reject request without token', async () => {
      await request(app)
        .post('/api/drawings')
        .field('drawingNumber', 'DWG-004')
        .field('title', 'No Auth')
        .field('categoryId', category.id)
        .attach('file', testFilePath)
        .expect(401)
    })
  })

  describe('GET /api/drawings', () => {
    beforeAll(async () => {
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/drawings')
          .set('Authorization', `Bearer ${engineerToken}`)
          .field('drawingNumber', `BULK-DWG-${i}`)
          .field('title', `Bulk Drawing ${i}`)
          .field('categoryId', category.id)
          .attach('file', testFilePath)
      }
    })

    it('should return paginated list of drawings', async () => {
      const res = await request(app)
        .get('/api/drawings')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ page: 1, limit: 5 })
        .expect(200)

      expect(res.body).toHaveProperty('drawings')
      expect(res.body).toHaveProperty('total')
      expect(res.body).toHaveProperty('page')
      expect(res.body).toHaveProperty('limit')
      expect(res.body).toHaveProperty('totalPages')
      expect(Array.isArray(res.body.drawings)).toBe(true)
    })

    it('should filter by drawing number (exact match)', async () => {
      const res = await request(app)
        .get('/api/drawings')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ drawingNumber: 'DWG-001' })
        .expect(200)

      expect(res.body.drawings.length).toBeGreaterThanOrEqual(1)
      expect(res.body.drawings[0].drawingNumber).toBe('DWG-001')
    })

    it('should filter by keyword (fuzzy search)', async () => {
      const res = await request(app)
        .get('/api/drawings')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ keyword: 'Test' })
        .expect(200)

      expect(res.body.drawings.length).toBeGreaterThanOrEqual(1)
    })

    it('should filter by category', async () => {
      const res = await request(app)
        .get('/api/drawings')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ categoryId: category.id })
        .expect(200)

      expect(res.body.drawings.length).toBeGreaterThanOrEqual(1)
      res.body.drawings.forEach((d: any) => {
        expect(d.category.id).toBe(category.id)
      })
    })

    it('should sort by field', async () => {
      const res = await request(app)
        .get('/api/drawings')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ sortBy: 'title', sortOrder: 'asc' })
        .expect(200)

      const titles = res.body.drawings.map((d: any) => d.title)
      const sorted = [...titles].sort()
      expect(titles).toEqual(sorted)
    })

    it('should reject invalid sortBy field', async () => {
      await request(app)
        .get('/api/drawings')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ sortBy: 'invalidField' })
        .expect(400)
    })

    it('should require authentication', async () => {
      await request(app)
        .get('/api/drawings')
        .expect(401)
    })
  })

  describe('GET /api/drawings/:id', () => {
    let drawingId: string

    beforeAll(async () => {
      const res = await request(app)
        .get('/api/drawings')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ drawingNumber: 'DWG-001' })

      drawingId = res.body.drawings[0].id
    })

    it('should return a single drawing', async () => {
      const res = await request(app)
        .get(`/api/drawings/${drawingId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(200)

      expect(res.body.drawing).toHaveProperty('id')
      expect(res.body.drawing).toHaveProperty('versions')
      expect(res.body.drawing).toHaveProperty('category')
    })

    it('should return 404 for non-existent drawing', async () => {
      await request(app)
        .get('/api/drawings/non-existent-id')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(404)
    })
  })

  describe('PUT /api/drawings/:id', () => {
    let drawingId: string

    beforeAll(async () => {
      const res = await request(app)
        .get('/api/drawings')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ drawingNumber: 'DWG-001' })

      drawingId = res.body.drawings[0].id
    })

    it('should update drawing as engineer', async () => {
      const res = await request(app)
        .put(`/api/drawings/${drawingId}`)
        .set('Authorization', `Bearer ${engineerToken}`)
        .send({ title: 'Updated Title' })
        .expect(200)

      expect(res.body.drawing.title).toBe('Updated Title')
    })

    it('should reject viewer from updating', async () => {
      await request(app)
        .put(`/api/drawings/${drawingId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ title: 'Viewer Update' })
        .expect(403)
    })

    it('should return 404 for non-existent drawing', async () => {
      await request(app)
        .put('/api/drawings/non-existent-id')
        .set('Authorization', `Bearer ${engineerToken}`)
        .send({ title: 'Update' })
        .expect(404)
    })
  })

  describe('DELETE /api/drawings/:id', () => {
    let drawingId: string

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/drawings')
        .set('Authorization', `Bearer ${engineerToken}`)
        .field('drawingNumber', `DELETE-DWG`)
        .field('title', 'To Be Deleted')
        .field('categoryId', category.id)
        .attach('file', testFilePath)

      drawingId = res.body.drawing.id
    })

    it('should delete drawing as engineer', async () => {
      await request(app)
        .delete(`/api/drawings/${drawingId}`)
        .set('Authorization', `Bearer ${engineerToken}`)
        .expect(200)

      await request(app)
        .get(`/api/drawings/${drawingId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(404)
    })

    it('should reject viewer from deleting', async () => {
      const res = await request(app)
        .post('/api/drawings')
        .set('Authorization', `Bearer ${engineerToken}`)
        .field('drawingNumber', `DELETE-DWG-2`)
        .field('title', 'To Be Deleted 2')
        .field('categoryId', category.id)
        .attach('file', testFilePath)

      await request(app)
        .delete(`/api/drawings/${res.body.drawing.id}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403)
    })
  })
})
