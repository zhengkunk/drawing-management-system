import { Router } from 'express'
import { upload, handleMulterError } from '../middleware/upload'
import { authenticateToken, requireRole } from '../middleware/auth'
import { createDrawing, getDrawing, updateDrawing, deleteDrawing, listDrawings } from '../controllers/drawingController'
import { createVersion, listVersions, getVersion, downloadVersion, deleteVersion } from '../controllers/versionController'

const router = Router()

router.use(authenticateToken)

router.get('/', listDrawings)

router.post(
  '/',
  requireRole('ENGINEER', 'ADMIN'),
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        return handleMulterError(err, req, res, next)
      }
      next()
    })
  },
  createDrawing,
)

router.get('/:id', getDrawing)

router.put('/:id', requireRole('ENGINEER', 'ADMIN'), updateDrawing)

router.delete('/:id', requireRole('ENGINEER', 'ADMIN'), deleteDrawing)

router.post(
  '/:drawingId/versions',
  requireRole('ENGINEER', 'ADMIN'),
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        return handleMulterError(err, req, res, next)
      }
      next()
    })
  },
  createVersion,
)

router.get('/:drawingId/versions', listVersions)

router.get('/:drawingId/versions/:versionId', getVersion)

router.get('/:drawingId/versions/:versionId/download', downloadVersion)

router.delete('/:drawingId/versions/:versionId', requireRole('ENGINEER', 'ADMIN'), deleteVersion)

export default router
