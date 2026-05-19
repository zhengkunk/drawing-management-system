import { Router } from 'express'
import { authenticateToken, requireRole } from '../middleware/auth'
import {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController'

const router = Router()

router.use(authenticateToken)

router.get('/', listCategories)

router.get('/:id', getCategory)

router.post('/', requireRole('ADMIN'), createCategory)

router.put('/:id', requireRole('ADMIN'), updateCategory)

router.delete('/:id', requireRole('ADMIN'), deleteCategory)

export default router
