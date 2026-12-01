import React, { useState } from 'react';
import { Header } from '../components/layout/Header';
import { BrowserPreview, type BrowserState } from '../modules/browser';
import {
  CrawlProgress,
  CrawledPagesList,
  PageExtractionPanel,
  type CrawlStatusResponse,
  type PageDetail,
  type PageSummary,
} from '../modules/crawler';

interface SplitViewProps {
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  backendOnline: boolean;
  targetUrl: string | null;
  onSelectView: (view: 'chat' | 'split') => void;
  sidebarCollapsed: boolean;
  browserState: BrowserState;
  onRefreshScreenshot: () => void;
  isRefreshingCrawlScreenshot?: boolean;
  onRetryBrowser?: () => void;
  crawlStatus: CrawlStatusResponse | null;
  crawledPages: PageSummary[];
  reportNote: string | null;
  selectedPageId: string | null;
  selectedPageDetail: PageDetail | null;
  previewMode: 'live' | 'page';
  onSetPreviewMode: (mode: 'live' | 'page') => void;
  liveStreamUrl: string | null;
  isStartingCrawl: boolean;
  isLoadingPage: boolean;
  crawlError: string | null;
  onSelectCrawledPage: (pageId: string) => void;
  onPauseCrawl: () => void;
  onResumeCrawl: () => void;
  onCancelCrawl: () => void;
  auditPhase?: string | null;
}

export const SplitView: React.FC<SplitViewProps> = ({
  onSendMessage,
  isLoading,
  backendOnline,
  targetUrl,
  onSelectView,
  sidebarCollapsed,
  browserState,
  onRefreshScreenshot,
  isRefreshingCrawlScreenshot,
  onRetryBrowser,
  crawlStatus,
  crawledPages,
  reportNote,
  selectedPageId,
  selectedPageDetail,
  previewMode,
  onSetPreviewMode,
  liveStreamUrl,
  isStartingCrawl,
  isLoadingPage,
  crawlError,
  onSelectCrawledPage,
  onPauseCrawl,
  onResumeCrawl,
  onCancelCrawl,
  auditPhase,
}) => {
  const [input, setInput] = useState('');
  const leftPadding = sidebarCollapsed ? 'pl-16' : 'pl-60';

  const extractDomain = (url: string | null): string => {
    if (!url) return 'Waiting for URL';
    try {
      const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
      return parsed.hostname;
    } catch {
      return url;
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput('');
  };

  const targetDomain = extractDomain(browserState.finalUrl || targetUrl);

  return (
    <div className={`${leftPadding} flex flex-col h-screen bg-white overflow-hidden transition-all duration-200`}>
      {/* Top Header */}
      <Header
        currentView="split"
        onSelectView={onSelectView}
        backendOnline={backendOnline}
        targetUrl={browserState.finalUrl || targetUrl}
        sidebarCollapsed={sidebarCollapsed}
      />

      {/* Workspace Body: Split View */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3 bg-white">
        {/* LEFT CRAWL & EXTRACTION PANEL (~384px) */}
        <section className="w-96 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden flex-shrink-0 shadow-sm">
          {/* Panel Header */}
          <div className="p-4 border-b border-slate-100 bg-white flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Live Browser &amp; Crawl</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Target: <span className="font-medium text-sky-600">{targetDomain}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectView('chat')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]">chat</span>
              <span>Chat Report</span>
            </button>
          </div>

          {/* Scrollable Crawl & Extraction Details */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {auditPhase && (auditPhase === 'analyzing' || auditPhase === 'synthesizing') && (
              <div className="p-3 rounded-lg border border-sky-200 bg-sky-50 flex items-center gap-2.5 text-xs text-sky-900">
                <span className="material-symbols-outlined text-[18px] animate-spin text-sky-600">sync</span>
                <span>
                  {auditPhase === 'analyzing'
                    ? 'Running all 12 audit analyzers across crawled pages...'
                    : 'Consolidating findings & generating audit report...'}
                </span>
              </div>
            )}

            {/* Playwright Website Crawl Progress */}
            <div>
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block mb-2">
                Playwright Website Crawl
              </span>
              <CrawlProgress
                crawlStatus={crawlStatus}
                isStarting={isStartingCrawl}
                error={crawlError}
                onPause={onPauseCrawl}
                onResume={onResumeCrawl}
                onCancel={onCancelCrawl}
              />
              {reportNote && crawlStatus?.status === 'completed' && (
                <p className="text-[11px] text-slate-500 mt-2 bg-slate-50 border border-slate-200 rounded-md p-2">
                  {reportNote}
                </p>
              )}
            </div>

            {/* Discovered / Crawled Pages List */}
            <CrawledPagesList
              pages={crawledPages}
              selectedPageId={selectedPageId}
              onSelectPage={onSelectCrawledPage}
            />

            {/* Selected Page Extraction Inspector */}
            <PageExtractionPanel
              page={selectedPageDetail}
              isLoading={isLoadingPage}
            />
          </div>

          {/* Clean Chat Input at Bottom */}
          <div className="p-3 border-t border-slate-200 bg-white">
            <form
              onSubmit={handleChatSubmit}
              className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 focus-within:border-sky-500 focus-within:bg-white transition-all"
            >
              <button
                className="w-7 h-7 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition flex-shrink-0"
                title="Add item"
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
                className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                placeholder="Ask about this audit..."
                type="text"
              />
              <button
                disabled={!input.trim() || isLoading}
                className={`w-7 h-7 rounded-md text-white flex items-center justify-center transition shadow-sm flex-shrink-0 ${
                  input.trim() && !isLoading
                    ? 'bg-sky-600 hover:bg-sky-700 cursor-pointer'
                    : 'bg-slate-300 cursor-not-allowed'
                }`}
                title="Send"
                type="submit"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT BROWSER / PLAYWRIGHT CHROMIUM PREVIEW */}
        <BrowserPreview
          browserState={browserState}
          onRefresh={onRefreshScreenshot}
          onRetry={onRetryBrowser}
          crawlOverride={
            previewMode === 'live' && liveStreamUrl
              ? {
                  url: crawlStatus?.current_url || crawlStatus?.original_url || targetUrl || '',
                  title: crawlStatus?.current_action || crawlStatus?.current_url || 'Live Chromium Browser',
                  screenshot: crawlStatus?.latest_screenshot || null,
                  liveStreamUrl,
                  hasActiveStream: Boolean(liveStreamUrl),
                  onWatchLive: () => onSetPreviewMode('live'),
                  isCrawling: crawlStatus?.status === 'running' || isStartingCrawl,
                  isRefreshing: isRefreshingCrawlScreenshot,
                }
              : selectedPageDetail
              ? {
                  url: selectedPageDetail.final_url,
                  title: selectedPageDetail.page_title,
                  screenshot: selectedPageDetail.screenshot,
                  liveStreamUrl: null,
                  hasActiveStream: Boolean(liveStreamUrl),
                  onWatchLive: () => onSetPreviewMode('live'),
                  isCrawling: crawlStatus?.status === 'running',
                  isRefreshing: isRefreshingCrawlScreenshot,
                }
              : crawlStatus || isStartingCrawl
              ? {
                  url: crawlStatus?.current_url || crawlStatus?.original_url || targetUrl || '',
                  title: crawlStatus?.current_url || crawlStatus?.original_url || 'Crawling...',
                  screenshot: crawlStatus?.latest_screenshot || null,
                  liveStreamUrl,
                  hasActiveStream: Boolean(liveStreamUrl),
                  onWatchLive: () => onSetPreviewMode('live'),
                  isCrawling: crawlStatus?.status === 'running' || isStartingCrawl,
                  isRefreshing: isRefreshingCrawlScreenshot,
                }
              : null
          }
        />
      </div>
    </div>
  );
};
