import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { verifyToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';

const router = Router();

const emailRule = body('email').isString().trim().toLowerCase().isEmail().withMessage('Enter a valid email');
const passwordRule = body('password')
  .isString()
  .withMessage('Password is required')
  .isLength({ min: 8, max: 72 })
  .withMessage('Password must be 8-72 characters')
  .matches(/[A-Za-z]/)
  .withMessage('Password must contain a letter')
  .matches(/\d/)
  .withMessage('Password must contain a number');

router.post(
  '/register',
  authLimiter,
  body('name').isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  emailRule,
  passwordRule,
  validate,
  ctrl.register,
);

router.post(
  '/login',
  authLimiter,
  emailRule,
  body('password').isString().notEmpty().withMessage('Password is required'),
  validate,
  ctrl.login,
);

router.get('/me', verifyToken, ctrl.me);
router.post('/logout', verifyToken, ctrl.logout);

export default router;
