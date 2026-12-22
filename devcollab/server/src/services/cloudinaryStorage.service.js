import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';

function assertCloudinaryConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      'Cloudinary storage requires CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET',
    );
  }
}

export function uploadBufferToCloudinary(buffer, { publicId, resourceType }) {
  assertCloudinaryConfigured();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: resourceType,
        type: 'authenticated',
        overwrite: false,
        unique_filename: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result) {
          reject(new Error('Cloudinary returned no upload result'));
          return;
        }
        resolve(result);
      },
    );
    stream.end(buffer);
  });
}

export async function removeCloudinaryAsset(publicId, resourceType) {
  assertCloudinaryConfigured();
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    type: 'authenticated',
    invalidate: true,
  });
  if (!['ok', 'not found'].includes(result?.result)) {
    throw new Error(
      `Cloudinary asset deletion failed: ${result?.result || 'unknown result'}`,
    );
  }
}

export async function fetchCloudinaryAsset(publicId, resourceType, format) {
  assertCloudinaryConfigured();
  const signedUrl = cloudinary.utils.private_download_url(publicId, format, {
    resource_type: resourceType,
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 60,
    attachment: true,
  });
  const response = await fetch(signedUrl);
  if (!response.ok) {
    throw new Error(`Cloudinary download failed with status ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
}
