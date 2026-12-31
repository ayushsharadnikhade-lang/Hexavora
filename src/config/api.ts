const rawBaseUrl =
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL.trim()
    : '';

/**
 * Optional hosted backend origin for packaged builds (e.g. Capacitor Android APK).
 * Leave empty for web & desktop PWA builds so requests remain same-origin.
 */
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
export const hasCustomApiBase = API_BASE_URL.length > 0;

/**
 * Resolves a backend API path against VITE_API_BASE_URL when configured.
 */
export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
}
