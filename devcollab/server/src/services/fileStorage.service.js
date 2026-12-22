import fs from 'node:fs/promises';
import path from 'node:path';
import { uploadDirectory } from '../config/upload.js';
import { removeCloudinaryAsset } from './cloudinaryStorage.service.js';

export async function removeUploadedFiles(attachments = []) {
  for (const attachment of attachments) {
    if (attachment?.publicId) {
      await removeCloudinaryAsset(
        attachment.publicId,
        attachment.resourceType || 'image',
      );
      continue;
    }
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
