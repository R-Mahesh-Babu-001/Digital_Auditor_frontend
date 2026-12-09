import { useState, useEffect, useCallback, useRef } from 'react';
import {
  cancelCrawl,
  getCrawledPage,
  getCrawlResults,
  getCrawlStatus,
  getEventsStreamUrl,
  getLiveStreamUrl,
  pauseCrawl,
  refreshCrawledPageScreenshot,
  resumeCrawl,
  startCrawl,
} from './crawlerApi';
import type { CrawlStatusResponse, PageDetail, PageSummary } from './types';

export function useCrawler() {
  const [crawlId, setCrawlId] = useState<string | null>(null);
  const [status, setStatus] = useState<CrawlStatusResponse | null>(null);
  const [pages, setPages] = useState<PageSummary[]>([]);
  const [reportNote, setReportNote] = useState<string | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [selectedPageDetail, setSelectedPageDetail] = useState<PageDetail | null>(null);
  const [previewMode, setPreviewMode] = useState<'live' | 'page'>('live');
  const [isStarting, setIsStarting] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [isRefreshingScreenshot, setIsRefreshingScreenshot] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pollTimerRef = useRef<number | null>(null);
  const selectedPageIdRef = useRef<string | null>(null);

  useEffect(() => {
    selectedPageIdRef.current = selectedPageId;
  }, [selectedPageId]);

  const clearPoll = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const fetchResultsAndAutoSelect = useCallback(async (id: string) => {
    try {
      const results = await getCrawlResults(id);
      setPages(results.pages);
      setReportNote(results.report_note);
      if (!selectedPageIdRef.current && results.pages.length > 0) {
        const firstId = results.pages[0].page_id;
        selectedPageIdRef.current = firstId;
        setSelectedPageId(firstId);
        const detail = await getCrawledPage(id, firstId);
        setSelectedPageDetail(detail);
      }
    } catch (err) {
      console.warn('Error fetching crawl results:', err);
    }
  }, []);

  const pollStatus = useCallback(
    async (id: string) => {
      try {
        const nextStatus = await getCrawlStatus(id);
        setStatus(nextStatus);
        await fetchResultsAndAutoSelect(id);

        if (nextStatus.status !== 'running' && nextStatus.status !== 'paused') {
          clearPoll();
          setPreviewMode('page');
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to poll crawl status';
        setError(msg);
        clearPoll();
      }
    },
    [clearPoll, fetchResultsAndAutoSelect]
  );

  useEffect(() => {
    if (!crawlId) return;

    clearPoll();
    const immediateTimer = window.setTimeout(() => {
      pollStatus(crawlId);
    }, 0);
    pollTimerRef.current = window.setInterval(() => {
      pollStatus(crawlId);
    }, 1500);

    let eventSource: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      try {
        eventSource = new EventSource(getEventsStreamUrl(crawlId));
        eventSource.onmessage = (ev) => {
          try {
            const payload = JSON.parse(ev.data);
            setStatus((prev) =>
              prev
                ? {
                    ...prev,
                    status: payload.status ?? prev.status,
                    pages_discovered: payload.pages_discovered ?? prev.pages_discovered,
                    pages_queued: payload.pages_queued ?? prev.pages_queued,
                    pages_visited: payload.pages_visited ?? prev.pages_visited,
                    pages_succeeded: payload.pages_succeeded ?? prev.pages_succeeded,
                    pages_failed: payload.pages_failed ?? prev.pages_failed,
                    pages_skipped: payload.pages_skipped ?? prev.pages_skipped,
                    current_url: payload.url ?? prev.current_url,
                    current_action: payload.message ?? prev.current_action,
                  }
                : prev
            );
            if (
              payload.event_type === 'crawl_completed' ||
              payload.event_type === 'crawl_cancelled'
            ) {
              pollStatus(crawlId);
              eventSource?.close();
            }
          } catch {
            // Ignore malformed keep-alive or partial event
          }
        };
        eventSource.onerror = () => {
          // Fall back silently to polling interval already active
          eventSource?.close();
        };
      } catch {
        // Fallback to polling
      }
    }

    return () => {
      window.clearTimeout(immediateTimer);
      clearPoll();
      eventSource?.close();
    };
  }, [crawlId, clearPoll, pollStatus]);

  const attachCrawlId = useCallback(
    (id: string) => {
      clearPoll();
      selectedPageIdRef.current = null;
      setError(null);
      setStatus(null);
      setPages([]);
      setReportNote(null);
      setSelectedPageId(null);
      setSelectedPageDetail(null);
      setPreviewMode('live');
      setCrawlId(id);
    },
    [clearPoll]
  );

  const beginCrawl = useCallback(
    async (url: string, maxPages = 100, maxDepth = 5) => {
      clearPoll();
      setIsStarting(true);
      setError(null);
      setStatus(null);
      setPages([]);
      setReportNote(null);
      setSelectedPageId(null);
      setSelectedPageDetail(null);
      setPreviewMode('live');

      try {
        const res = await startCrawl({ url, max_pages: maxPages, max_depth: maxDepth });
        setCrawlId(res.crawl_id);
        return res;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to start crawl';
        setError(msg);
        throw err;
      } finally {
        setIsStarting(false);
      }
    },
    [clearPoll]
  );

  const selectPage = useCallback(
    async (pageId: string) => {
      if (!crawlId) return;
      selectedPageIdRef.current = pageId;
      setSelectedPageId(pageId);
      setPreviewMode('page');
      setIsLoadingPage(true);
      try {
        const detail = await getCrawledPage(crawlId, pageId);
        setSelectedPageDetail(detail);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to load page details';
        setError(msg);
      } finally {
        setIsLoadingPage(false);
      }
    },
    [crawlId]
  );

  const refreshSelectedScreenshot = useCallback(async () => {
    if (!crawlId || !selectedPageIdRef.current) return;
    const targetPageId = selectedPageIdRef.current;
    setIsRefreshingScreenshot(true);
    try {
      const res = await refreshCrawledPageScreenshot(crawlId, targetPageId);
      setSelectedPageDetail((prev) =>
        prev && prev.page_id === targetPageId ? { ...prev, screenshot: res.screenshot } : prev
      );
      setPages((prev) =>
        prev.map((p) => (p.page_id === targetPageId ? { ...p, screenshot: res.screenshot } : p))
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to refresh screenshot';
      setError(msg);
    } finally {
      setIsRefreshingScreenshot(false);
    }
  }, [crawlId]);

  const pause = useCallback(async () => {
    if (!crawlId) return;
    try {
      await pauseCrawl(crawlId);
      await pollStatus(crawlId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to pause crawl';
      setError(msg);
    }
  }, [crawlId, pollStatus]);

  const resume = useCallback(async () => {
    if (!crawlId) return;
    try {
      await resumeCrawl(crawlId);
      await pollStatus(crawlId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to resume crawl';
      setError(msg);
    }
  }, [crawlId, pollStatus]);

  const cancel = useCallback(async () => {
    if (!crawlId) return;
    try {
      await cancelCrawl(crawlId);
      await pollStatus(crawlId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to cancel crawl';
      setError(msg);
    }
  }, [crawlId, pollStatus]);

  const reset = useCallback(() => {
    clearPoll();
    selectedPageIdRef.current = null;
    setCrawlId(null);
    setStatus(null);
    setPages([]);
    setReportNote(null);
    setSelectedPageId(null);
    setSelectedPageDetail(null);
    setPreviewMode('live');
    setError(null);
  }, [clearPoll]);

  const isLiveActive = status?.status === 'running' || status?.status === 'paused';
  const liveStreamUrl = crawlId && isLiveActive ? getLiveStreamUrl(crawlId) : null;

  return {
    crawlId,
    crawlStatus: status,
    crawledPages: pages,
    reportNote,
    selectedPageId,
    selectedPageDetail,
    previewMode,
    setPreviewMode,
    liveStreamUrl,
    isStartingCrawl: isStarting,
    isLoadingPage,
    isRefreshingScreenshot,
    crawlError: error,
    attachCrawlId,
    beginCrawl,
    selectPage,
    refreshSelectedScreenshot,
    pauseCrawl: pause,
    resumeCrawl: resume,
    cancelCrawl: cancel,
    resetCrawler: reset,
  };
}
