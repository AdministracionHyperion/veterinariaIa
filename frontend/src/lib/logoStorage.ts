import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';

export type LogoScopeKind = 'entidades' | 'veterinarias';

const LOGO_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'svg']);
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;

function extensionFromFile(file: File): string {
  const fromMime = file.type.startsWith('image/') ? file.type.split('/')[1]?.toLowerCase() : '';
  if (fromMime === 'jpeg') return 'jpg';
  if (fromMime === 'svg+xml') return 'svg';
  if (fromMime && LOGO_EXTENSIONS.has(fromMime)) return fromMime;

  const fromName = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
  if (fromName === 'jpeg') return 'jpg';
  if (fromName === 'svg+xml') return 'svg';
  if (fromName && LOGO_EXTENSIONS.has(fromName)) return fromName;

  return 'png';
}

function safeSegment(value: string): string {
  return value.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'sin_scope';
}

export function assertLogoFile(file: File): void {
  if (!file.type.startsWith('image/')) {
    throw new Error('El logo debe ser una imagen.');
  }
  if (file.size > MAX_LOGO_BYTES) {
    throw new Error('El logo no puede superar 2 MB.');
  }
}

export function buildLogoStoragePath(
  kind: LogoScopeKind,
  scopeId: string,
  file: File,
  now = Date.now(),
): string {
  const ext = extensionFromFile(file);
  return `logos/${kind}/${safeSegment(scopeId)}/${now}.${ext}`;
}

export async function uploadAccountLogo(kind: LogoScopeKind, scopeId: string, file: File): Promise<string> {
  assertLogoFile(file);
  const storageRef = ref(storage, buildLogoStoragePath(kind, scopeId, file));
  const result = await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(result.ref);
}
