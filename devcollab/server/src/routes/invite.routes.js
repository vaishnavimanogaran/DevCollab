import { Router } from 'express';
import { param } from 'express-validator';
import * as ctrl from '../controllers/workspace.controller.js';
import { validate } from '../middleware/validate.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();
const tokenRule = param('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid invite token');

router.get('/:token', tokenRule, validate, ctrl.previewInvite); // public preview
router.post('/:token/accept', verifyToken, tokenRule, validate, ctrl.acceptInvite);

export default router;
