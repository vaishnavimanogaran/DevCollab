import { Router } from 'express';
import mongoose from 'mongoose';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();
const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];

router.get('/', (_req, res) =>
  sendSuccess(res, {
    status: 'ok',
    uptime: Math.round(process.uptime()),
    node: process.version,
    database: dbStates[mongoose.connection.readyState] ?? 'unknown',
    timestamp: new Date().toISOString(),
  }),
);

export default router;
