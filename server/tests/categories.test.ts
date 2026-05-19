import request from 'supertest'
import { describe, it, expect, afterAll, beforeAll } from 'vitest'
import { app } from '../src/app'
import {
  cleanupDatabase,
  createTestAdmin,
  createTestViewer,
  createTestCategory,
  getToken,
} from './setup'

describe('Categories API', () => {
  let adminToken: string
  let viewerToken: string

  beforeAll(async () => {
    const admin = await createTestAdmin()
    const viewer = await createTestViewer()
    adminToken = getToken(admin)
    viewerToken = getToken(viewer)
  })

  afterAll(async () => {
    await cleanupDatabase()
  })

  describe('POST /api/categories', () => {
    it('should create a category as admin', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Category',
          description: 'A test category',
        })
        .expect(201)

      expect(res.body.category).toHaveProperty('id')
      expect(res.body.category.name).toBe('Test Category')
      expect(res.body.category.description).toBe('A test category')
    })

    it('should create a child category', async () => {
      const parent = await createTestCategory()

      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Child Category',
          description: 'A child category',
          parentCategoryId: parent.id,
        })
        .expect(201)

      expect(res.body.category.parentCategory).toBeDefined()
      expect(res.body.category.parentCategory.id).toBe(parent.id)
    })

    it('should reject duplicate category name', async () => {
      await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Duplicate Test' })
        .expect(201)

      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Duplicate Test' })
        .expect(409)

      expect(res.body.error).toContain('already exists')
    })

    it('should reject missing name', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ description: 'No name' })
        .expect(400)

      expect(res.body.error).toContain('required')
    })

    it('should reject viewer from creating categories', async () => {
      await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ name: 'Viewer Attempt' })
        .expect(403)
    })
  })

  describe('GET /api/categories', () => {
    it('should list all categories', async () => {
      const res = await request(app)
        .get('/api/categories')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(200)

      expect(res.body).toHaveProperty('categories')
      expect(Array.isArray(res.body.categories)).toBe(true)
    })
  })

  describe('GET /api/categories/:id', () => {
    let categoryId: string

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Get Test Category' })

      categoryId = res.body.category.id
    })

    it('should return a category by id', async () => {
      const res = await request(app)
        .get(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(200)

      expect(res.body.category.name).toBe('Get Test Category')
    })

    it('should return 404 for non-existent category', async () => {
      await request(app)
        .get('/api/categories/non-existent-id')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(404)
    })
  })

  describe('PUT /api/categories/:id', () => {
    let categoryId: string

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Update Test Category' })

      categoryId = res.body.category.id
    })

    it('should update a category as admin', async () => {
      const res = await request(app)
        .put(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Category Name' })
        .expect(200)

      expect(res.body.category.name).toBe('Updated Category Name')
    })

    it('should reject viewer from updating categories', async () => {
      await request(app)
        .put(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ name: 'Viewer Update' })
        .expect(403)
    })

    it('should reject category being its own parent', async () => {
      const res = await request(app)
        .put(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ parentCategoryId: categoryId })
        .expect(400)

      expect(res.body.error).toContain('own parent')
    })
  })

  describe('DELETE /api/categories/:id', () => {
    let categoryId: string

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Delete Test Category' })

      categoryId = res.body.category.id
    })

    it('should delete a category as admin', async () => {
      await request(app)
        .delete(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)

      await request(app)
        .get(`/api/categories/${categoryId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(404)
    })

    it('should reject viewer from deleting categories', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Delete Test 2' })

      await request(app)
        .delete(`/api/categories/${res.body.category.id}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403)
    })
  })
})
