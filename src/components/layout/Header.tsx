import React from 'react';

interface HeaderProps {
  currentView: 'chat' | 'split';
  onSelectView: (view: 'chat' | 'split') => void;
  backendOnline: boolean;
  targetUrl: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onSelectView,
  backendOnline,
  targetUrl,
}) => {
  const isSplit = currentView === 'split';

  const extractDomain = (url: string | null): string => {
    if (!url) return 'Waiting for URL';
    try {
      const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
      return parsed.hostname;
    } catch {
      return url;
    }
  };

  return (
    <header className="h-14 w-full bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between flex-shrink-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 type-description font-medium text-slate-700 flex-shrink-0">
          <span
            className={`w-2 h-2 rounded-full ${
              backendOnline ? 'bg-emerald-500' : 'bg-red-500'
            }`}
          />
          <span>{backendOnline ? 'Audit Engine Active' : 'Backend Offline'}</span>
        </div>
        <div className="h-4 w-px bg-slate-200 hidden sm:block flex-shrink-0"></div>
        <span className="type-description text-slate-500 truncate hidden sm:inline">
          Target site:{' '}
          <strong className="font-mono text-slate-800 font-medium">
            {extractDomain(targetUrl)}
          </strong>
        </span>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Global Chat Only / Split View Toggle */}
        <div
          className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200"
          role="group"
          aria-label="Workspace view mode"
        >
          <button
            onClick={() => onSelectView('chat')}
            aria-pressed={!isSplit}
            className={`px-3 py-1 text-xs rounded flex items-center gap-1.5 transition cursor-pointer ${
              !isSplit
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900 font-medium'
            }`}
            type="button"
          >
            <span
              className={`material-symbols-outlined text-[15px] ${
                !isSplit ? 'text-sky-600' : ''
              }`}
            >
              chat
            </span>
            <span>Chat Only</span>
          </button>
          <button
            onClick={() => onSelectView('split')}
            aria-pressed={isSplit}
            className={`px-3 py-1 text-xs rounded flex items-center gap-1.5 transition cursor-pointer ${
              isSplit
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900 font-medium'
            }`}
            type="button"
          >
            <span
              className={`material-symbols-outlined text-[15px] ${
                isSplit ? 'text-sky-600' : ''
              }`}
            >
              splitscreen
            </span>
            <span>Split View</span>
          </button>
        </div>
      </div>
    </header>
  );
};
