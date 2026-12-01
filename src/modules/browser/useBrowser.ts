import { useState, useCallback } from 'react';
import type { BrowserState } from './types';
import { openBrowser, refreshScreenshot, closeBrowser } from './api';

const initialState: BrowserState = {
  sessionId: null,
  requestedUrl: null,
  finalUrl: null,
  pageTitle: null,
  screenshot: null,
  status: 'idle',
  error: null,
  httpStatus: null,
  isRefreshing: false,
};

export function useBrowser() {
  const [state, setState] = useState<BrowserState>(initialState);

  const openUrl = useCallback(async (url: string) => {
    setState((prev) => ({
      ...prev,
      status: 'loading',
      requestedUrl: url,
      error: null,
    }));

    try {
      const data = await openBrowser(url);
      setState({
        sessionId: data.session_id,
        requestedUrl: data.requested_url,
        finalUrl: data.final_url,
        pageTitle: data.page_title,
        screenshot: data.screenshot,
        status: 'loaded',
        error: data.error || null,
        httpStatus: data.http_status || 200,
        isRefreshing: false,
      });
      return data;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown navigation error';
      setState((prev) => ({
        ...prev,
        status: 'error',
        error: message,
        isRefreshing: false,
      }));
      throw err;
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!state.sessionId) return;

    setState((prev) => ({ ...prev, isRefreshing: true }));

    try {
      const data = await refreshScreenshot(state.sessionId);
      setState((prev) => ({
        ...prev,
        screenshot: data.screenshot,
        finalUrl: data.current_url,
        pageTitle: data.page_title,
        isRefreshing: false,
        error: null,
      }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to refresh screenshot';
      setState((prev) => ({
        ...prev,
        isRefreshing: false,
        error: message,
      }));
    }
  }, [state.sessionId]);

  const close = useCallback(async () => {
    if (state.sessionId) {
      try {
        await closeBrowser(state.sessionId);
      } catch (e) {
        console.error('Error closing browser session:', e);
      }
    }
    setState(initialState);
  }, [state.sessionId]);

  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  return {
    browserState: state,
    openUrl,
    refresh,
    close,
    reset,
  };
}
