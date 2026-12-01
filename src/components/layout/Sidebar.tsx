import React from 'react';

interface SidebarProps {
  currentView: 'chat' | 'split';
  onSelectView: (view: 'chat' | 'split') => void;
  onNewAudit: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  onNewAudit,
  isCollapsed,
  onToggleCollapse,
}) => {
  const isSplit = currentView === 'split';
  const sidebarWidth = isCollapsed ? 'w-16' : isSplit ? 'w-60' : 'w-64';

  return (
    <aside
      className={`fixed left-0 top-0 h-full ${sidebarWidth} bg-white border-r border-slate-200 z-50 flex flex-col justify-between py-4 transition-all duration-200`}
    >
      <div className="flex flex-col gap-2">
        {/* Workspace Brand */}
        <div className="px-5 flex items-center justify-between pb-1">
          <div className="flex items-center gap-2.5">
            <div className="flex flex-col">
              <span className="font-semibold text-sm text-slate-900 tracking-tight">AuditCopilot</span>
              {isSplit && !isCollapsed && (
                <span className="text-[11px] text-slate-500 font-medium">Simple Website Audit</span>
              )}
            </div>
          </div>
          <button
            onClick={onToggleCollapse}
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">
              {isCollapsed ? 'dock_to_right' : 'dock_to_left'}
            </span>
          </button>
        </div>

        {/* New Audit Button */}
        <div className="px-3 pt-1">
          <button
            onClick={onNewAudit}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-white text-xs font-medium shadow-sm transition ${
              isSplit ? 'bg-sky-600 hover:bg-sky-700 rounded-lg py-2' : 'bg-brand-500 hover:bg-brand-600'
            }`}
            type="button"
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">add</span>
              {!isCollapsed && <span>{isSplit ? 'New Audit' : 'New Website Audit'}</span>}
            </div>
            {!isCollapsed && (
              <span className="font-mono text-[10px] text-white/80 bg-white/20 px-1.5 py-0.5 rounded">
                ⌘K
              </span>
            )}
          </button>
        </div>

        {/* Navigation Section */}
        {!isCollapsed && (
          <div className="px-5 pt-3 pb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Navigation
            </span>
          </div>
        )}

        <nav className="flex flex-col gap-1 px-3">
          {/* Screen 1 View Link */}
          <button
            onClick={() => onSelectView('chat')}
            className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition text-left ${
              !isSplit
                ? 'bg-brand-50 text-brand-600 font-semibold'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">chat_bubble</span>
            {!isCollapsed && <span className="truncate">Live Audit Stream</span>}
          </button>

          {/* Screen 2 View Link */}
          <button
            onClick={() => onSelectView('split')}
            className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition text-left ${
              isSplit
                ? 'bg-sky-50 text-sky-700 font-semibold'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">
              {isSplit ? 'side_navigation' : 'splitscreen'}
            </span>
            {!isCollapsed && <span className="truncate">Split View Audit</span>}
          </button>

          {/* Past Audits */}
          <button
            onClick={onNewAudit}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-50 hover:text-slate-900 text-xs font-medium transition text-left"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">history</span>
            {!isCollapsed && <span className="truncate">Past Audits</span>}
          </button>

          {/* Saved Reports */}
          <button
            onClick={() => onSelectView('split')}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-50 hover:text-slate-900 text-xs font-medium transition text-left"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">description</span>
            {!isCollapsed && <span className="truncate">{isSplit ? 'Reports' : 'Saved Reports'}</span>}
          </button>
        </nav>
      </div>

      {/* User / Bottom Settings Section */}
      <div className="flex flex-col gap-2 px-3">
        <div className="h-px bg-slate-100 mx-2"></div>
        <div className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition cursor-pointer">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-medium text-xs border border-slate-200">
              AV
            </div>
            {!isCollapsed && (
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-semibold text-slate-800">Alex Vance</span>
                <span className="text-[10px] text-slate-400">
                  {isSplit ? 'Site Auditor' : 'Team Admin'}
                </span>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <span className="material-symbols-outlined text-slate-400 text-[16px]">
              {isSplit ? 'more_horiz' : 'more_vert'}
            </span>
          )}
        </div>
      </div>
    </aside>
  );
};
