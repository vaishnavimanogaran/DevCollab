import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from './env.js';
import { isCloudinaryConfigured } from './cloudinary.js';
import { ApiError } from '../utils/ApiError.js';

export const uploadDirectory = path.resolve(process.cwd(), 'uploads');
if (env.storageDriver === 'local') {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const allowedTypes = new Map([
  ['.png', new Set(['image/png'])],
  ['.jpg', new Set(['image/jpeg'])],
  ['.jpeg', new Set(['image/jpeg'])],
  ['.gif', new Set(['image/gif'])],
  ['.webp', new Set(['image/webp'])],
  ['.pdf', new Set(['application/pdf'])],
  ['.txt', new Set(['text/plain'])],
  ['.csv', new Set(['text/csv', 'application/vnd.ms-excel'])],
  ['.md', new Set(['text/markdown', 'text/plain'])],
]);

const localStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

export const singleAttachment = multer({
  storage: env.storageDriver === 'cloud' ? multer.memoryStorage() : localStorage,
  limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const acceptedMimes = allowedTypes.get(extension);
    if (!acceptedMimes?.has(file.mimetype)) {
      callback(ApiError.badRequest('Unsupported file type'));
      return;
    }
    callback(null, true);
  },
});

export function requireStorageConfigured(_req, _res, next) {
  if (env.storageDriver === 'cloud' && !isCloudinaryConfigured()) {
    next(
      new Error(
        'Cloudinary storage requires CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET',
      ),
    );
    return;
  }
  if (!['local', 'cloud'].includes(env.storageDriver)) {
    next(new Error(`Unsupported file storage driver: ${env.storageDriver}`));
    return;
  }
  next();
}
