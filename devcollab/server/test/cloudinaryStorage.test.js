import { Writable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const cloudinaryConfig = jest.fn();
const uploadStream = jest.fn();
const destroyAsset = jest.fn();
const privateDownloadUrl = jest.fn();

jest.unstable_mockModule('cloudinary', () => ({
  v2: {
    config: cloudinaryConfig,
    uploader: { upload_stream: uploadStream, destroy: destroyAsset },
    utils: { private_download_url: privateDownloadUrl },
  },
}));

process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-key';
process.env.CLOUDINARY_API_SECRET = 'test-secret';

const { fetchCloudinaryAsset, removeCloudinaryAsset, uploadBufferToCloudinary } =
  await import('../src/services/cloudinaryStorage.service.js');

describe('Cloudinary storage service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  beforeEach(() => {
    uploadStream.mockReset();
    destroyAsset.mockReset();
    privateDownloadUrl.mockReset();
  });

  it('streams the in-memory file buffer to Cloudinary', async () => {
    const buffer = Buffer.from('file contents');
    const uploadResult = {
      public_id: 'devcollab/attachments/file',
      resource_type: 'image',
      secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/file',
    };
    const received = [];
    uploadStream.mockImplementation(
      (options, callback) =>
        new Writable({
          write(chunk, _encoding, done) {
            received.push(Buffer.from(chunk));
            done();
          },
          final(done) {
            callback(null, uploadResult);
            done();
          },
        }),
    );

    await expect(
      uploadBufferToCloudinary(buffer, {
        publicId: 'devcollab/attachments/file',
        resourceType: 'image',
      }),
    ).resolves.toBe(uploadResult);

    expect(uploadStream).toHaveBeenCalledWith(
      {
        public_id: 'devcollab/attachments/file',
        resource_type: 'image',
        type: 'authenticated',
        overwrite: false,
        unique_filename: false,
      },
      expect.any(Function),
    );
    expect(Buffer.concat(received)).toEqual(buffer);
  });

  it('deletes Cloudinary assets using their original resource type', async () => {
    destroyAsset.mockResolvedValue({ result: 'ok' });

    await expect(
      removeCloudinaryAsset('devcollab/attachments/file.pdf', 'raw'),
    ).resolves.toBeUndefined();
    expect(destroyAsset).toHaveBeenCalledWith('devcollab/attachments/file.pdf', {
      resource_type: 'raw',
      type: 'authenticated',
      invalidate: true,
    });
  });

  it('surfaces Cloudinary deletion failures', async () => {
    destroyAsset.mockResolvedValue({ result: 'error' });

    await expect(
      removeCloudinaryAsset('devcollab/attachments/file', 'image'),
    ).rejects.toThrow('Cloudinary asset deletion failed: error');
  });

  it('fetches authenticated assets using a short-lived signed download URL', async () => {
    const signedUrl = 'https://api.cloudinary.com/signed-download';
    const file = Buffer.from('file contents');
    privateDownloadUrl.mockReturnValue(signedUrl);
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      arrayBuffer: async () => file,
    });

    await expect(
      fetchCloudinaryAsset('devcollab/attachments/file.pdf', 'raw', 'pdf'),
    ).resolves.toEqual(file);
    expect(privateDownloadUrl).toHaveBeenCalledWith(
      'devcollab/attachments/file.pdf',
      'pdf',
      expect.objectContaining({
        resource_type: 'raw',
        type: 'authenticated',
        expires_at: expect.any(Number),
        attachment: true,
      }),
    );
    expect(fetch).toHaveBeenCalledWith(signedUrl);
  });
});
