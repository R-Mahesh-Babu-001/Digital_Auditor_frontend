import { apiFetch } from '../auth/authApi';
import type {
  BrowserOpenRequest,
  BrowserOpenResponse,
  BrowserScreenshotResponse,
  BrowserCloseResponse,
  BrowserSessionStatus,
} from './types';

/**
 * Open a website in Playwright Chromium and capture its initial screenshot.
 */
export async function openBrowser(url: string): Promise<BrowserOpenResponse> {
  const payload: BrowserOpenRequest = { url };
  const response = await apiFetch('/api/browser/open', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errorDetail = `Failed to open website (${response.status} ${response.statusText})`;
    try {
      const errJson = await response.json();
      if (errJson.detail) {
        errorDetail = errJson.detail;
      }
    } catch {
      // Use fallback
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

/**
 * Refresh the screenshot of an active Playwright browser session.
 */
export async function refreshScreenshot(sessionId: string): Promise<BrowserScreenshotResponse> {
  const response = await apiFetch(`/api/browser/${encodeURIComponent(sessionId)}/screenshot`);

  if (!response.ok) {
    let errorDetail = `Failed to refresh screenshot (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson.detail) {
        errorDetail = errJson.detail;
      }
    } catch {
      // Fallback
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

/**
 * Close the browser session and release its Chromium page and context.
 */
export async function closeBrowser(sessionId: string): Promise<BrowserCloseResponse> {
  const response = await apiFetch(`/api/browser/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error(`Failed to close browser session: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get current session metadata and status.
 */
export async function getSessionStatus(sessionId: string): Promise<BrowserSessionStatus> {
  const response = await apiFetch(`/api/browser/${encodeURIComponent(sessionId)}/status`);

  if (!response.ok) {
    throw new Error(`Failed to fetch browser status: ${response.statusText}`);
  }

  return response.json();
}
