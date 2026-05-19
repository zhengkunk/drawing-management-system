import { Router } from 'express'
import {
  listUsers,
  getUser,
  createUser,
  updateUser,
  updateUserRole,
  deleteUser,
} from '../controllers/userController'
import { authenticateToken, requireRole } from '../middleware/auth'

const router = Router()

router.use(authenticateToken)
router.use(requireRole('ADMIN'))

router.get('/', listUsers)
router.get('/:id', getUser)
router.post('/', createUser)
router.put('/:id', updateUser)
router.put('/:id/role', updateUserRole)
router.delete('/:id', deleteUser)

export default router
