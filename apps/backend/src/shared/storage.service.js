import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

function resolveExtension(file) {
  if (MIME_EXT[file.mimetype]) return MIME_EXT[file.mimetype];
  const ext = path.extname(file.originalname || '').toLowerCase();
  return ext || '.bin';
}

export async function uploadFile(file, folder = 'general') {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'File buffer is required for upload');
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `${Date.now()}-${crypto.randomUUID()}${resolveExtension(file)}`;
  const storageKey = `${safeFolder}/${filename}`;

  if (env.STORAGE_PROVIDER === 'supabase') {
    const uploadUrl = `${env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/${env.SUPABASE_BUCKET}/${storageKey}`;
    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': file.mimetype,
        'x-upsert': 'true',
      },
      body: file.buffer,
    });

    if (!response.ok) {
      throw new ApiError(502, `Supabase storage upload failed with status ${response.status}`);
    }

    const publicUrl = `${env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/${env.SUPABASE_BUCKET}/${storageKey}`;
    return { url: publicUrl, storageKey };
  }

  const targetDir = path.join(UPLOADS_ROOT, safeFolder);
  await fs.mkdir(targetDir, { recursive: true });
  const targetPath = path.join(targetDir, filename);
  await fs.writeFile(targetPath, file.buffer);

  return {
    url: `/uploads/${storageKey}`,
    storageKey,
  };
}

export async function deleteFile(storageKey) {
  if (!storageKey) return;

  if (env.STORAGE_PROVIDER === 'supabase') {
    const deleteUrl = `${env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/${env.SUPABASE_BUCKET}/${storageKey}`;
    await fetch(deleteUrl, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
    }).catch(() => {});
    return;
  }

  const targetPath = path.resolve(UPLOADS_ROOT, storageKey);
  if (targetPath.startsWith(UPLOADS_ROOT)) {
    await fs.unlink(targetPath).catch(() => {});
  }
}

export default { uploadFile, deleteFile };
