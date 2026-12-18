import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { uploadDirectory } from '../config/upload.js';

export async function removeUploadedFiles(attachments = []) {
  if (env.storageDriver !== 'local') return;
  for (const attachment of attachments) {
    if (!attachment?.filename) continue;
    const filename = path.basename(attachment.filename);
    const filePath = path.resolve(uploadDirectory, filename);
    if (path.dirname(filePath) !== uploadDirectory) {
      throw new Error('Invalid stored upload path');
    }
    try {
      await fs.unlink(filePath);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
}
