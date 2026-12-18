import { Router } from 'express';
import { param } from 'express-validator';
import * as ctrl from '../controllers/upload.controller.js';
import { verifyToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get(
  '/:filename',
  verifyToken,
  param('filename').matches(/^[a-f\d-]{36}\.(png|jpe?g|gif|webp|pdf|txt|csv|md)$/i),
  validate,
  ctrl.downloadAttachment,
);

export default router;
