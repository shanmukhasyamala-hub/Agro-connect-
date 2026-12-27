import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../firebase';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

export function isDataUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  return value.trim().toLowerCase().startsWith('data:');
}

export function buildStorageMediaPath(
  folder: string,
  fileName: string,
  timestamp: number = Date.now()
): string {
  const cleanFolder = folder
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9/_-]+/g, '-')
    .replace(/^\/+|\/+$/g, '') || 'uploads';

  const cleanFileName = fileName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'photo.jpg';

  return `agro-connect-media/${cleanFolder}/${timestamp}_${cleanFileName}`;
}

export async function uploadImageToFirebaseStorage(
  file: File,
  folder: string
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image is larger than 8 MB. Please pick a smaller image.');
  }
  if (!storage) {
    throw new Error(
      'Firebase Storage is not initialized. Check your Firebase configuration in agro-connect-68954.'
    );
  }

  const objectPath = buildStorageMediaPath(folder, file.name);
  const storageRef = ref(storage, objectPath);

  try {
    const snapshot = await uploadBytes(storageRef, file, {
      contentType: file.type || 'image/jpeg',
      cacheControl: 'public, max-age=31536000',
    });
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return downloadUrl;
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code.includes('unauthorized') || code.includes('permission-denied')) {
      throw new Error(
        'Firebase Storage upload blocked (storage/unauthorized). Allow writes to agro-connect-media/ in Firebase Storage rules, or paste a public HTTPS image URL.'
      );
    }
    if (code.includes('canceled')) {
      throw new Error('Image upload was cancelled.');
    }
    throw new Error(
      `Firebase Storage upload failed${code ? ` (${code})` : ''}. Check Storage rules for agro-connect-68954 or paste a public HTTPS image URL.`
    );
  }
}
