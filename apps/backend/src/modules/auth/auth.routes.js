import { Router } from 'express';
import { login, getMe, logout } from './auth.controller.js';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { LoginSchema } from './auth.schemas.js';
import { loginRateLimit } from '../../middleware/rateLimit.js';

const router = Router();

router.post('/login',  loginRateLimit, validate(LoginSchema), login);
router.get('/me',      authenticate, getMe);
router.post('/logout', authenticate, logout);

export default router;
