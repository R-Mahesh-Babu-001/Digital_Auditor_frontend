import React from 'react';
import type { CrawlStatusResponse } from '../types';

interface CrawlProgressProps {
  crawlStatus: CrawlStatusResponse | null;
  isStarting: boolean;
  error: string | null;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
}

export const CrawlProgress: React.FC<CrawlProgressProps> = ({
  crawlStatus,
  isStarting,
  error,
  onPause,
  onResume,
  onCancel,
}) => {
  if (isStarting && !crawlStatus) {
    return (
      <div className="p-3 rounded-lg border border-sky-200 bg-sky-50/70 flex items-center gap-2.5">
        <span className="material-symbols-outlined text-sky-600 text-[18px] animate-spin">sync</span>
        <div>
          <div className="type-description font-semibold text-sky-900">Launching Playwright Crawler...</div>
          <div className="type-description text-sky-700">Initializing Chromium browser context</div>
        </div>
      </div>
    );
  }

  if (error && !crawlStatus) {
    return (
      <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 type-body text-rose-700">
        <span className="font-semibold">Crawl Error:</span> {error}
      </div>
    );
  }

  if (!crawlStatus) {
    return (
      <div className="p-3 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50">
        <span className="material-symbols-outlined text-slate-400 text-[20px] mb-1">travel_explore</span>
        <p className="type-description font-medium text-slate-600">No active website crawl</p>
        <p className="type-description text-slate-400 mt-0.5">
          Submit a website URL in the chat input to launch Playwright Chromium and crawl internal pages.
        </p>
      </div>
    );
  }

  const isRunning = crawlStatus.status === 'running';
  const isPaused = crawlStatus.status === 'paused';
  const isActive = isRunning || isPaused;

  const statusColors: Record<string, string> = {
    running: 'bg-amber-50 text-amber-700 border-amber-200',
    paused: 'bg-sky-50 text-sky-700 border-sky-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
    failed: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <div className="space-y-2.5">
      {/* Status & Controls Row */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
            statusColors[crawlStatus.status] || statusColors.running
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isRunning
                ? 'bg-amber-500 animate-pulse'
                : isPaused
                ? 'bg-sky-500'
                : crawlStatus.status === 'completed'
                ? 'bg-emerald-500'
                : crawlStatus.status === 'failed'
                ? 'bg-rose-500'
                : 'bg-slate-400'
            }`}
          />
          <span className="capitalize">{crawlStatus.status}</span>
        </span>

        {isActive && (
          <div className="flex items-center gap-1.5">
            {isRunning ? (
              <button
                onClick={onPause}
                type="button"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-[11px] font-medium transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">pause_circle</span>
                <span>Pause</span>
              </button>
            ) : (
              <button
                onClick={onResume}
                type="button"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-[11px] font-medium transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">play_circle</span>
                <span>Resume</span>
              </button>
            )}
            <button
              onClick={onCancel}
              type="button"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-medium transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]">stop_circle</span>
              <span>Stop</span>
            </button>
          </div>
        )}
      </div>

      {/* Current Agent Action */}
      {crawlStatus.current_action && (
        <div className="px-2.5 py-1.5 rounded-lg bg-sky-50/70 border border-sky-200/80 flex items-center gap-2 text-[11px] text-sky-900">
          <span className="material-symbols-outlined text-[14px] text-sky-600">
            {isRunning ? 'smart_toy' : 'pause'}
          </span>
          <span className="font-medium truncate">{crawlStatus.current_action}</span>
        </div>
      )}

      {/* Real Counts Grid */}
      <div className="grid grid-cols-3 gap-1.5">
        <div className="p-2 rounded-lg border border-slate-200 bg-white">
          <div className="text-[10px] text-slate-500 uppercase font-semibold">Discovered</div>
          <div className="text-sm font-bold text-slate-900">{crawlStatus.pages_discovered}</div>
        </div>
        <div className="p-2 rounded-lg border border-slate-200 bg-white">
          <div className="text-[10px] text-slate-500 uppercase font-semibold">Visited</div>
          <div className="text-sm font-bold text-slate-900">
            {crawlStatus.pages_visited}
            <span className="text-[10px] font-normal text-slate-400">/{crawlStatus.max_pages}</span>
          </div>
        </div>
        <div className="p-2 rounded-lg border border-slate-200 bg-white">
          <div className="text-[10px] text-slate-500 uppercase font-semibold">Succeeded</div>
          <div className="text-sm font-bold text-emerald-700">{crawlStatus.pages_succeeded}</div>
        </div>
        <div className="p-2 rounded-lg border border-slate-200 bg-white">
          <div className="text-[10px] text-slate-500 uppercase font-semibold">Queued</div>
          <div className="text-sm font-bold text-sky-700">{crawlStatus.pages_queued}</div>
        </div>
        <div className="p-2 rounded-lg border border-slate-200 bg-white">
          <div className="text-[10px] text-slate-500 uppercase font-semibold">Failed</div>
          <div className="text-sm font-bold text-rose-600">{crawlStatus.pages_failed}</div>
        </div>
        <div className="p-2 rounded-lg border border-slate-200 bg-white">
          <div className="text-[10px] text-slate-500 uppercase font-semibold">Skipped</div>
          <div className="text-sm font-bold text-slate-600">{crawlStatus.pages_skipped}</div>
        </div>
      </div>

      {/* Current URL & Depth */}
      {crawlStatus.current_url && (
        <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
          <div className="flex items-center justify-between text-slate-500 mb-0.5">
            <span className="font-medium">Crawling (depth {crawlStatus.current_depth}/{crawlStatus.max_depth})</span>
          </div>
          <div className="font-mono text-slate-800 truncate">{crawlStatus.current_url}</div>
        </div>
      )}

      {/* Recent Agent Actions */}
      {crawlStatus.recent_events.length > 0 && (
        <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1 max-h-24 overflow-y-auto">
          <div className="text-[10px] font-bold text-slate-500 uppercase">Recent Agent Actions</div>
          {crawlStatus.recent_events
            .slice(-5)
            .reverse()
            .map((ev, idx) => (
              <div key={idx} className="text-[11px] text-slate-600 truncate">
                • {ev.message}
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
