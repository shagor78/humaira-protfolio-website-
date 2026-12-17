import { apiFetch } from '../lib/apiClient.ts';

export async function downloadPdfFromUrl(url: string, filename: string): Promise<void> {
  const safeName = (filename || 'Resume.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
  const res = await apiFetch(url);
  if (!res.ok) {
    throw new Error('Failed to download resume file.');
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = safeName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
