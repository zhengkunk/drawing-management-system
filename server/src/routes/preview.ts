import { Router } from 'express'
import { authenticateToken } from '../middleware/auth'
import { previewDrawing, previewFile } from '../controllers/previewController'

const router = Router()

router.use(authenticateToken)

router.get('/drawings/:drawingId/preview', previewDrawing)

router.get('/files/preview/:versionId', previewFile)

export default router
