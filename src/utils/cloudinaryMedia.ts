const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB (Cloudinary unsigned free tier limit)

export const DEFAULT_CLOUDINARY_CLOUD_NAME = 'iui3wrfv';
export const DEFAULT_CLOUDINARY_UPLOAD_PRESET = 'agro_connect_unsigned';

export interface CloudinaryUploadConfig {
  cloudName: string;
  uploadPreset: string;
  uploadUrl: string;
}

function cleanEnvValue(value: string | undefined): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed || trimmed.startsWith('PASTE_YOUR_')) return '';
  return trimmed;
}

export function resolveCloudinaryConfig(
  envOverride?: Record<string, string | undefined>
): CloudinaryUploadConfig {
  const viteEnv: Record<string, string | undefined> =
    envOverride ?? ((import.meta as { env?: Record<string, string | undefined> }).env ?? {});

  const cloudName =
    cleanEnvValue(viteEnv.VITE_CLOUDINARY_CLOUD_NAME) || DEFAULT_CLOUDINARY_CLOUD_NAME;
  const uploadPreset =
    cleanEnvValue(viteEnv.VITE_CLOUDINARY_UPLOAD_PRESET) || DEFAULT_CLOUDINARY_UPLOAD_PRESET;

  return {
    cloudName,
    uploadPreset,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
  };
}

export function isDataUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  return value.trim().toLowerCase().startsWith('data:');
}

export async function uploadImageToCloudinary(
  file: File,
  options?: {
    fetchImpl?: typeof fetch;
    envOverride?: Record<string, string | undefined>;
  }
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image is larger than 10 MB. Please choose a smaller image.');
  }

  const { uploadPreset, uploadUrl } = resolveCloudinaryConfig(options?.envOverride);
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const fetchFn = options?.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await fetchFn(uploadUrl, {
      method: 'POST',
      body: formData,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Network error';
    throw new Error(
      `Cloudinary upload failed (${detail}). Check your internet connection or paste a public HTTPS image URL.`
    );
  }

  let payload: { secure_url?: string; error?: { message?: string } } | null = null;
  try {
    payload = (await response.json()) as { secure_url?: string; error?: { message?: string } };
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const reason = payload?.error?.message || `HTTP ${response.status}`;
    throw new Error(
      `Cloudinary upload failed (${reason}). Verify unsigned preset "${uploadPreset}" is enabled in Cloudinary.`
    );
  }

  const secureUrl = typeof payload?.secure_url === 'string' ? payload.secure_url.trim() : '';
  if (!secureUrl || !secureUrl.startsWith('https://')) {
    throw new Error('Cloudinary did not return a valid secure_url. Please retry or paste an HTTPS URL.');
  }

  return secureUrl;
}
