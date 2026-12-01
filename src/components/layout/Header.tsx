import React from 'react';

interface HeaderProps {
  currentView: 'chat' | 'split';
  onSelectView: (view: 'chat' | 'split') => void;
  backendOnline: boolean;
  targetUrl: string | null;
  sidebarCollapsed: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onSelectView,
  backendOnline,
  targetUrl,
  sidebarCollapsed,
}) => {
  const isSplit = currentView === 'split';
  const leftOffset = sidebarCollapsed ? 'left-16' : isSplit ? 'left-60' : 'left-64';

  const extractDomain = (url: string | null): string => {
    if (!url) return 'Waiting for URL';
    try {
      const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
      return parsed.hostname;
    } catch {
      return url;
    }
  };

  if (isSplit) {
    // Screen 2 Header (Reference B, h-14)
    return (
      <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between flex-shrink-0 z-30">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700">
            <span
              className={`w-2 h-2 rounded-full ${
                backendOnline ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            />
            <span>{backendOnline ? 'Audit Engine Active' : 'Backend Offline'}</span>
          </div>
          <div className="h-4 w-px bg-slate-200"></div>
          <span className="text-xs text-slate-500">
            Target site: <strong className="text-slate-800 font-medium">{extractDomain(targetUrl)}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Switcher Pill */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              onClick={() => onSelectView('split')}
              className="px-3 py-1 text-xs font-semibold rounded bg-white text-slate-900 shadow-sm flex items-center gap-1.5"
              type="button"
            >
              <span className="material-symbols-outlined text-[15px] text-sky-600">splitscreen</span>
              <span>Split View</span>
            </button>
            <button
              onClick={() => onSelectView('chat')}
              className="px-3 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition"
              type="button"
            >
              <span className="material-symbols-outlined text-[15px]">chat</span>
              <span>Chat Only</span>
            </button>
          </div>

          <button
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition"
            title="Share Report"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">share</span>
          </button>
        </div>
      </header>
    );
  }

  // Screen 1 Header (Reference A, h-16)
  return (
    <header
      className={`fixed top-0 ${leftOffset} right-0 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 z-40 flex items-center justify-between px-8 transition-all duration-200`}
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-full text-xs font-medium text-slate-700">
          <span className="material-symbols-outlined text-brand-500 text-[16px]">psychology</span>
          <span>Audit Engine 4.0</span>
          <span className="material-symbols-outlined text-slate-400 text-[14px]">expand_more</span>
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-200 px-2.5 py-1 rounded-full">
          <span
            className={`w-2 h-2 rounded-full ${
              backendOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'
            }`}
          />
          <span className="text-[11px] text-slate-500 font-medium">
            {backendOnline ? 'Ready' : 'Offline'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Stream / Split Switcher */}
        <div className="flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200/80">
          <button
            onClick={() => onSelectView('chat')}
            className="px-3 py-1 rounded-full bg-white text-slate-900 shadow-sm text-xs font-medium flex items-center gap-1.5"
            type="button"
          >
            <span className="material-symbols-outlined text-[15px] text-brand-600">chat</span>
            <span>Stream</span>
          </button>
          <button
            onClick={() => onSelectView('split')}
            className="px-3 py-1 rounded-full text-slate-600 hover:text-slate-900 text-xs font-medium flex items-center gap-1.5 transition"
            type="button"
          >
            <span className="material-symbols-outlined text-[15px]">splitscreen</span>
            <span>Split</span>
          </button>
        </div>

        <div className="h-4 w-px bg-slate-200 mx-1"></div>

        <button
          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
          title="Share Audit"
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">share</span>
        </button>
        <button
          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
          title="Tune Settings"
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">tune</span>
        </button>
      </div>
    </header>
  );
};
