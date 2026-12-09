import { apiFetch, getAccessToken } from '../auth/authApi';
import type {
  CrawlCancelResponse,
  CrawlResultsResponse,
  CrawlStartRequest,
  CrawlStartResponse,
  CrawlStatusResponse,
  PageDetail,
} from './types';

async function parseError(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (data?.detail) return String(data.detail);
  } catch {
    // Use fallback
  }
  return fallback;
}

export async function startCrawl(request: CrawlStartRequest): Promise<CrawlStartResponse> {
  const response = await apiFetch('/api/crawler/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to start crawl (${response.status})`));
  }
  return response.json();
}

export async function getCrawlStatus(crawlId: string): Promise<CrawlStatusResponse> {
  const response = await apiFetch(`/api/crawler/${encodeURIComponent(crawlId)}/status`);
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to get crawl status (${response.status})`));
  }
  return response.json();
}

export async function getCrawlResults(crawlId: string): Promise<CrawlResultsResponse> {
  const response = await apiFetch(`/api/crawler/${encodeURIComponent(crawlId)}/results`);
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to get crawl results (${response.status})`));
  }
  return response.json();
}

export async function getCrawledPage(crawlId: string, pageId: string): Promise<PageDetail> {
  const response = await apiFetch(
    `/api/crawler/${encodeURIComponent(crawlId)}/pages/${encodeURIComponent(pageId)}`
  );
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to get page detail (${response.status})`));
  }
  return response.json();
}

export async function refreshCrawledPageScreenshot(
  crawlId: string,
  pageId: string
): Promise<{ crawl_id: string; page_id: string; final_url: string; screenshot: string }> {
  const response = await apiFetch(
    `/api/crawler/${encodeURIComponent(crawlId)}/pages/${encodeURIComponent(pageId)}/refresh-screenshot`,
    { method: 'POST' }
  );
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to refresh screenshot (${response.status})`));
  }
  return response.json();
}

export async function pauseCrawl(crawlId: string): Promise<CrawlCancelResponse> {
  const response = await apiFetch(`/api/crawler/${encodeURIComponent(crawlId)}/pause`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to pause crawl (${response.status})`));
  }
  return response.json();
}

export async function resumeCrawl(crawlId: string): Promise<CrawlCancelResponse> {
  const response = await apiFetch(`/api/crawler/${encodeURIComponent(crawlId)}/resume`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to resume crawl (${response.status})`));
  }
  return response.json();
}

export function getLiveStreamUrl(crawlId: string): string {
  const token = getAccessToken();
  const base = `/api/crawler/${encodeURIComponent(crawlId)}/stream`;
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
}

export function getEventsStreamUrl(crawlId: string): string {
  const token = getAccessToken();
  const base = `/api/crawler/${encodeURIComponent(crawlId)}/events`;
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
}

export async function cancelCrawl(crawlId: string): Promise<CrawlCancelResponse> {
  const response = await apiFetch(`/api/crawler/${encodeURIComponent(crawlId)}/cancel`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to cancel crawl (${response.status})`));
  }
  return response.json();
}
