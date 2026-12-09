import React from 'react';
import type { BrowserState } from '../types';

interface CrawlPreviewOverride {
  url: string;
  title: string;
  screenshot: string | null;
  liveStreamUrl?: string | null;
  hasActiveStream?: boolean;
  onWatchLive?: () => void;
  statusLabel?: string;
  isCrawling?: boolean;
  isRefreshing?: boolean;
}

interface BrowserPreviewProps {
  browserState: BrowserState;
  onRefresh: () => void;
  onRetry?: () => void;
  crawlOverride?: CrawlPreviewOverride | null;
}

export const BrowserPreview: React.FC<BrowserPreviewProps> = ({
  browserState,
  onRefresh,
  onRetry,
  crawlOverride,
}) => {
  const { status: rawStatus, requestedUrl, finalUrl: rawFinalUrl, pageTitle: rawPageTitle, screenshot: rawScreenshot, error, isRefreshing: rawIsRefreshing } = browserState;

  const finalUrl = crawlOverride?.url || rawFinalUrl;
  const pageTitle = crawlOverride?.title || rawPageTitle;
  const screenshot = crawlOverride?.screenshot || rawScreenshot;
  const liveStreamUrl = crawlOverride?.liveStreamUrl || null;
  const isRefreshing = crawlOverride?.isRefreshing ?? rawIsRefreshing;
  const status = crawlOverride
    ? liveStreamUrl || crawlOverride.screenshot
      ? 'loaded'
      : crawlOverride.isCrawling
      ? 'loading'
      : rawStatus
    : rawStatus;

  const displayUrl = finalUrl || requestedUrl || 'about:blank';

  const getStatusBadge = () => {
    switch (status) {
      case 'loading':
        return (
          <span className="inline-flex items-center gap-1 type-description font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            Launching Chromium...
          </span>
        );
      case 'error':
        return (
          <span className="inline-flex items-center gap-1 type-description font-medium text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            Blocked / Failed
          </span>
        );
      case 'loaded':
        return (
          <span className="inline-flex items-center gap-1 type-description font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            {isRefreshing ? 'Refreshing...' : 'Chromium Active'}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 type-description font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            Idle
          </span>
        );
    }
  };

  return (
    <section className="flex-1 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      {/* Browser Window Frame Header (Stitch Reference B) */}
      <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center justify-between">
        {/* Window Traffic Dots */}
        <div className="flex items-center gap-1.5 w-16">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
        </div>

        {/* Browser Controls & URL Bar */}
        <div className="flex-1 max-w-xl flex items-center gap-2 mx-auto">
          <div className="flex items-center text-slate-400 gap-0.5">
            <button
              className="w-6 h-6 flex items-center justify-center hover:text-slate-700 transition"
              type="button"
              title="Back"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            </button>
            <button
              className="w-6 h-6 flex items-center justify-center hover:text-slate-700 transition"
              type="button"
              title="Forward"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
            <button
              onClick={onRefresh}
              disabled={status !== 'loaded' || isRefreshing}
              className={`w-6 h-6 flex items-center justify-center transition ${
                status === 'loaded' && !isRefreshing
                  ? 'hover:text-sky-600 text-slate-600 cursor-pointer'
                  : 'text-slate-300 cursor-not-allowed'
              }`}
              type="button"
              title="Refresh screenshot from Chromium"
            >
              <span className={`material-symbols-outlined text-[16px] ${isRefreshing ? 'animate-spin text-sky-600' : ''}`}>
                refresh
              </span>
            </button>
          </div>

          {/* Address Bar */}
          <div className="flex-1 flex items-center justify-between bg-white border border-slate-200 rounded-md px-3 py-1 shadow-xs text-xs">
            <div className="flex items-center gap-1.5 overflow-hidden">
              <span className="material-symbols-outlined text-slate-400 text-[14px]">
                {status === 'loaded' ? 'lock' : status === 'error' ? 'error' : 'public'}
              </span>
              <span className="text-slate-800 font-mono text-[12px] truncate">
                {displayUrl}
              </span>
            </div>
            <span
              className={`text-[11px] font-medium ${
                status === 'loaded'
                  ? 'text-emerald-600'
                  : status === 'error'
                  ? 'text-rose-600'
                  : status === 'loading'
                  ? 'text-amber-600'
                  : 'text-slate-400'
              }`}
            >
              {status === 'loaded'
                ? 'Rendered'
                : status === 'loading'
                ? 'Loading...'
                : status === 'error'
                ? 'Error'
                : 'Ready'}
            </span>
          </div>
        </div>

        {/* Right Status Indicator */}
        <div className="min-w-16 flex justify-end">
          {getStatusBadge()}
        </div>
      </div>

      {/* Viewport Canvas */}
      <div className="flex-1 overflow-y-auto bg-slate-50 relative flex flex-col">
        {/* Loading State */}
        {status === 'loading' && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 mb-4 animate-bounce">
              <span className="material-symbols-outlined text-[32px] animate-spin">sync</span>
            </div>
            <h3 className="text-sm font-semibold text-slate-800 mb-1">
              Navigating with Playwright Chromium
            </h3>
            <p className="text-xs text-slate-500 font-mono mb-2">
              {requestedUrl}
            </p>
            <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
              Waiting for DOM ready and JavaScript hydration to generate a high-resolution screenshot...
            </p>
          </div>
        )}

        {/* Error State */}
        {status === 'error' && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mb-4">
              <span className="material-symbols-outlined text-[32px]">shield</span>
            </div>
            <h3 className="text-sm font-semibold text-slate-800 mb-1">
              Navigation Blocked or Failed
            </h3>
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3 max-w-md my-3 font-mono text-left break-words">
              {error || 'An unknown network error occurred.'}
            </div>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              Requests to localhost, private IP ranges, cloud metadata, or invalid domains are rejected by backend SSRF security.
            </p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium transition shadow-xs"
                type="button"
              >
                Try Again
              </button>
            )}
          </div>
        )}

        {/* Loaded State (Live Stream or Screenshot from Playwright) */}
        {status === 'loaded' && (liveStreamUrl || screenshot) && (
          <div className="flex-1 flex flex-col w-full h-full bg-slate-100">
            {/* Target Metadata Bar */}
            <div className="p-2.5 bg-white border-b border-slate-200 flex items-center justify-between text-xs text-slate-600 px-4">
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="material-symbols-outlined text-sky-600 text-[16px] flex-shrink-0">
                  {liveStreamUrl ? 'live_tv' : 'screenshot_monitor'}
                </span>
                <span className="font-semibold text-slate-900 truncate">
                  {pageTitle || finalUrl}
                </span>
                {liveStreamUrl ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                    LIVE BROWSER
                  </span>
                ) : (
                  <span className="text-slate-400 text-[11px] hidden sm:inline">
                    • 1280×800 Chromium Viewport
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                {!liveStreamUrl && crawlOverride?.hasActiveStream && crawlOverride.onWatchLive && (
                  <button
                    type="button"
                    onClick={crawlOverride.onWatchLive}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-medium cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[13px]">live_tv</span>
                    <span>Watch Live</span>
                  </button>
                )}
                <a
                  href={finalUrl || requestedUrl || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-700 font-medium"
                >
                  <span>Open in tab</span>
                  <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                </a>
              </div>
            </div>

            {/* Live Chromium Display Stream or Captured Screenshot */}
            <div className="flex-1 overflow-y-auto p-4 flex justify-center items-start">
              <div className="bg-white rounded-lg shadow-md border border-slate-200 overflow-hidden max-w-full">
                <img
                  src={liveStreamUrl || screenshot || ''}
                  alt={
                    liveStreamUrl
                      ? `Live Playwright Chromium stream for ${finalUrl}`
                      : `Playwright render of ${pageTitle || finalUrl}`
                  }
                  className="w-full h-auto block select-none"
                  style={{ minWidth: '800px' }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {status === 'idle' && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 mb-4 shadow-xs">
              <span className="material-symbols-outlined text-[32px] text-sky-500">desktop_windows</span>
            </div>
            <h3 className="text-sm font-semibold text-slate-700 mb-1">
              No Website Loaded
            </h3>
            <p className="text-xs text-slate-500 max-w-sm leading-relaxed mb-4">
              Enter a website URL in the chat or prompt dock to launch Playwright Chromium and render a live website preview.
            </p>
            <div className="text-[11px] text-slate-500 max-w-md bg-white border border-slate-200 rounded-lg p-2.5 leading-normal text-left shadow-xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 mb-1">
                <span className="material-symbols-outlined text-emerald-600 text-[15px]">verified_user</span>
                <span>Playwright Chromium Engine Ready</span>
              </div>
              <span>
                Chromium 159 is installed on the backend. When a public URL is entered, it navigates the site, waits for DOM hydration, and captures an authentic rendered preview.
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
