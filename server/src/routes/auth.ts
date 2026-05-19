import { Router } from 'express'
import { register, login, getMe } from '../controllers/authController'
import { authenticateToken, requireRole } from '../middleware/auth'

const router = Router()

router.post('/register', requireRole('ADMIN'), register)
router.post('/login', login)
router.get('/me', authenticateToken, getMe)

export default router
