import request from 'supertest'
import { describe, it, expect, afterAll, beforeAll } from 'vitest'
import { app } from '../src/app'
import {
  cleanupDatabase,
  createTestAdmin,
  createTestEngineer,
  createTestCategory,
  getToken,
} from './setup'
import { prisma } from '../src/utils/prisma'
import path from 'path'
import fs from 'fs'

describe('Versions API', () => {
  let engineerToken: string
  let viewerToken: string
  let category: any
  let drawingId: string
  let testFilePath: string

  beforeAll(async () => {
    const engineer = await createTestEngineer()
    const viewer = await createTestAdmin()
    engineerToken = getToken(engineer)
    viewerToken = getToken(viewer)

    category = await createTestCategory()
    testFilePath = path.join(__dirname, 'fixtures', 'test-version.pdf')
    const fixturesDir = path.dirname(testFilePath)
    if (!fs.existsSync(fixturesDir)) {
      fs.mkdirSync(fixturesDir, { recursive: true })
    }
    fs.writeFileSync(testFilePath, '%PDF-1.4 fake pdf content for version')

    const drawingRes = await request(app)
      .post('/api/drawings')
      .set('Authorization', `Bearer ${engineerToken}`)
      .field('drawingNumber', 'VERSION-DWG-001')
      .field('title', 'Drawing for Versions')
      .field('categoryId', category.id)
      .attach('file', testFilePath)

    drawingId = drawingRes.body.drawing.id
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

  describe('POST /api/drawings/:drawingId/versions', () => {
    it('should create a new version for a drawing', async () => {
      const versionPath = path.join(__dirname, 'fixtures', 'version2.pdf')
      fs.writeFileSync(versionPath, '%PDF-1.4 version 2 content')

      const res = await request(app)
        .post(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${engineerToken}`)
        .field('changeDescription', 'Second version')
        .attach('file', versionPath)
        .expect(201)

      expect(res.body.version).toHaveProperty('id')
      expect(res.body.version.versionNumber).toBe(2)
      expect(res.body.version.changeDescription).toBe('Second version')

      fs.unlinkSync(versionPath)
    })

    it('should auto-increment version number', async () => {
      const versionPath = path.join(__dirname, 'fixtures', 'version3.pdf')
      fs.writeFileSync(versionPath, '%PDF-1.4 version 3 content')

      const res = await request(app)
        .post(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${engineerToken}`)
        .attach('file', versionPath)
        .expect(201)

      expect(res.body.version.versionNumber).toBe(3)

      fs.unlinkSync(versionPath)
    })

    it('should reject if drawing not found', async () => {
      const versionPath = path.join(__dirname, 'fixtures', 'version4.pdf')
      fs.writeFileSync(versionPath, '%PDF-1.4 content')

      await request(app)
        .post('/api/drawings/non-existent-id/versions')
        .set('Authorization', `Bearer ${engineerToken}`)
        .attach('file', versionPath)
        .expect(404)

      fs.unlinkSync(versionPath)
    })

    it('should reject viewer from creating versions', async () => {
      const versionPath = path.join(__dirname, 'fixtures', 'version5.pdf')
      fs.writeFileSync(versionPath, '%PDF-1.4 content')

      await request(app)
        .post(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .attach('file', versionPath)
        .expect(403)

      fs.unlinkSync(versionPath)
    })

    it('should reject without file', async () => {
      await request(app)
        .post(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${engineerToken}`)
        .field('changeDescription', 'No file')
        .expect(400)
    })
  })

  describe('GET /api/drawings/:drawingId/versions', () => {
    it('should list all versions for a drawing', async () => {
      const res = await request(app)
        .get(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(200)

      expect(res.body).toHaveProperty('versions')
      expect(Array.isArray(res.body.versions)).toBe(true)
      expect(res.body.versions.length).toBeGreaterThanOrEqual(2)
    })

    it('should return versions in descending order', async () => {
      const res = await request(app)
        .get(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(200)

      const versions = res.body.versions
      for (let i = 0; i < versions.length - 1; i++) {
        expect(versions[i].versionNumber).toBeGreaterThan(versions[i + 1].versionNumber)
      }
    })

    it('should return 404 for non-existent drawing', async () => {
      await request(app)
        .get('/api/drawings/non-existent-id/versions')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(404)
    })
  })

  describe('GET /api/drawings/:drawingId/versions/:versionId', () => {
    let versionId: string

    beforeAll(async () => {
      const res = await request(app)
        .get(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${viewerToken}`)

      versionId = res.body.versions[0].id
    })

    it('should return a specific version', async () => {
      const res = await request(app)
        .get(`/api/drawings/${drawingId}/versions/${versionId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(200)

      expect(res.body.version).toHaveProperty('id')
      expect(res.body.version.id).toBe(versionId)
    })

    it('should return 404 for non-existent version', async () => {
      await request(app)
        .get(`/api/drawings/${drawingId}/versions/non-existent`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(404)
    })
  })

  describe('DELETE /api/drawings/:drawingId/versions/:versionId', () => {
    let deletableVersionId: string

    beforeAll(async () => {
      const versionPath = path.join(__dirname, 'fixtures', 'delete-version.pdf')
      fs.writeFileSync(versionPath, '%PDF-1.4 delete me')

      const res = await request(app)
        .post(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${engineerToken}`)
        .attach('file', versionPath)

      deletableVersionId = res.body.version.id

      fs.unlinkSync(versionPath)
    })

    it('should delete a non-current version', async () => {
      const currentRes = await request(app)
        .get(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${viewerToken}`)

      const oldestVersion = currentRes.body.versions[currentRes.body.versions.length - 1]
      if (oldestVersion.versionNumber > 1) {
        await request(app)
          .delete(`/api/drawings/${drawingId}/versions/${oldestVersion.id}`)
          .set('Authorization', `Bearer ${engineerToken}`)
          .expect(200)
      }
    })

    it('should reject deleting the current version', async () => {
      const currentRes = await request(app)
        .get(`/api/drawings/${drawingId}/versions`)
        .set('Authorization', `Bearer ${viewerToken}`)

      const currentVersion = currentRes.body.versions[0]

      await request(app)
        .delete(`/api/drawings/${drawingId}/versions/${currentVersion.id}`)
        .set('Authorization', `Bearer ${engineerToken}`)
        .expect(400)
    })

    it('should reject viewer from deleting versions', async () => {
      await request(app)
        .delete(`/api/drawings/${drawingId}/versions/${deletableVersionId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403)
    })
  })
})
