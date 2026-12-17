import { handleStaticFallbackRequest } from './staticPortfolioStore.ts';

export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const isPdfRequest = input.startsWith('/api/resume/download');

  try {
    const res = await fetch(input, init);
    const contentType = (res.headers.get('content-type') || '').toLowerCase();

    if (res.ok) {
      if (isPdfRequest && contentType.includes('application/pdf')) {
        return res;
      }
      if (!isPdfRequest && contentType.includes('application/json')) {
        return res;
      }
      // Static hosts (e.g. Vercel SPA rewrites) sometimes return 200 text/html for /api/* paths
      return handleStaticFallbackRequest(input, init);
    }

    // Real backend validation/auth/not-found JSON error (< 500): return directly
    if (contentType.includes('application/json') && res.status < 500) {
      return res;
    }

    // 404 HTML, 405, 500 DB unavailable, 502/503/504 -> fall back cleanly
    return handleStaticFallbackRequest(input, init);
  } catch {
    return handleStaticFallbackRequest(input, init);
  }
}
