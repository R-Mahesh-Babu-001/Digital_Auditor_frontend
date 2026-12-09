import React, { useEffect, useRef, useState } from 'react';
import { getDisplayName, type AuthUser } from '../../modules/auth';
import type { Conversation, Workspace } from '../../modules/workspace';
import { ProfileDropdown } from './ProfileDropdown';
import { UserAvatar } from './UserAvatar';

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  workspaces: Workspace[];
  conversations: Conversation[];
  historyConversations: Conversation[];
  activeConversationId: string;
  activeWorkspaceId: string | null;
  onOpenCreateWorkspace: () => void;
  onOpenUploadGuidelines: () => void;
  onToggleWorkspaceExpand: (workspaceId: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onNewChatInWorkspace: (workspaceId: string | null) => void;
  onRequestRenameWorkspace: (workspace: Workspace) => void;
  onRequestDeleteWorkspace: (workspace: Workspace) => void;
  onRequestRenameConversation: (conversation: Conversation) => void;
  onMoveConversation: (conversationId: string, workspaceId: string | null) => void;
  onRequestDeleteConversation: (conversation: Conversation) => void;
  user?: AuthUser | null;
  isProfileLoading?: boolean;
  profileError?: string | null;
  onRetryProfile?: () => void;
  onViewProfile?: () => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  workspaces,
  conversations,
  historyConversations,
  activeConversationId,
  activeWorkspaceId,
  onOpenCreateWorkspace,
  onOpenUploadGuidelines,
  onToggleWorkspaceExpand,
  onSelectConversation,
  onNewChatInWorkspace,
  onRequestRenameWorkspace,
  onRequestDeleteWorkspace,
  onRequestRenameConversation,
  onMoveConversation,
  onRequestDeleteConversation,
  user = null,
  isProfileLoading = false,
  profileError = null,
  onRetryProfile,
  onViewProfile,
  onLogout,
}) => {
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [moveSubmenuId, setMoveSubmenuId] = useState<string | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const profileContainerRef = useRef<HTMLDivElement>(null);

  const sidebarWidth = isCollapsed ? 'w-16' : 'w-64';

  useEffect(() => {
    if (!openMenuKey) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuKey(null);
        setMoveSubmenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuKey(null);
        setMoveSubmenuId(null);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuKey]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (
        profileContainerRef.current &&
        !profileContainerRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  const closeMenus = () => {
    setOpenMenuKey(null);
    setMoveSubmenuId(null);
  };

  const renderConversationRow = (conv: Conversation, nested: boolean) => {
    const isActive = conv.conversation_id === activeConversationId;
    const menuKey = `conv:${conv.conversation_id}`;
    const isMenuOpen = openMenuKey === menuKey;

    return (
      <div
        key={conv.conversation_id}
        className={`relative group flex items-center rounded-lg transition ${
          nested ? 'pl-6 pr-1.5' : 'px-2'
        } ${
          isActive
            ? 'bg-sky-50 text-[#000080] font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectConversation(conv.conversation_id)}
          title={conv.title}
          className="flex-1 min-w-0 flex items-center gap-2 py-1.5 text-left type-navigation cursor-pointer"
        >
          <span className="material-symbols-outlined text-[15px] flex-shrink-0 opacity-75">
            chat_bubble_outline
          </span>
          <span className="truncate whitespace-nowrap">{conv.title}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMoveSubmenuId(null);
            setOpenMenuKey(isMenuOpen ? null : menuKey);
          }}
          aria-label={`Actions for ${conv.title}`}
          title="Conversation actions"
          className={`w-6 h-6 rounded flex items-center justify-center flex-shrink-0 text-slate-400 hover:text-[#000080] hover:bg-slate-200/60 transition cursor-pointer ${
            isMenuOpen ? 'opacity-100 text-[#000080]' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">more_horiz</span>
        </button>

        {isMenuOpen && (
          <div
            ref={menuContainerRef}
            role="menu"
            aria-label={`Menu for ${conv.title}`}
            className="absolute right-1 top-full mt-1 w-48 bg-white rounded-xl shadow-lg border border-slate-200 p-1 z-[70] flex flex-col"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                closeMenus();
                onRequestRenameConversation(conv);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg type-navigation text-slate-700 hover:bg-slate-50 hover:text-[#000080] text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">edit</span>
              <span>Rename</span>
            </button>

            {conv.workspace_id !== null && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  closeMenus();
                  onMoveConversation(conv.conversation_id, null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg type-navigation text-slate-700 hover:bg-slate-50 hover:text-[#000080] text-left cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">history</span>
                <span>Remove from workspace</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() =>
                setMoveSubmenuId(moveSubmenuId === conv.conversation_id ? null : conv.conversation_id)
              }
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg type-navigation text-slate-700 hover:bg-slate-50 hover:text-[#000080] text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[15px]">drive_file_move</span>
                <span>Move to workspace</span>
              </span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            </button>

            {moveSubmenuId === conv.conversation_id && (
              <div className="pl-3 pr-1 py-1 border-t border-b border-slate-100 space-y-0.5 max-h-32 overflow-y-auto">
                {workspaces.length === 0 ? (
                  <div className="px-2 py-1 type-description text-slate-400">No workspaces yet</div>
                ) : (
                  workspaces.map((ws) => (
                    <button
                      key={ws.workspace_id}
                      type="button"
                      disabled={conv.workspace_id === ws.workspace_id}
                      onClick={() => {
                        closeMenus();
                        onMoveConversation(conv.conversation_id, ws.workspace_id);
                      }}
                      className="w-full flex items-center gap-1.5 px-2 py-1 rounded text-left type-description text-slate-700 hover:bg-slate-50 hover:text-[#000080] disabled:text-slate-300 disabled:cursor-not-allowed truncate cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px] flex-shrink-0">folder</span>
                      <span className="truncate">{ws.name}</span>
                    </button>
                  ))
                )}
              </div>
            )}

            <div className="my-1 h-px bg-slate-100" role="separator" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                closeMenus();
                onRequestDeleteConversation(conv);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg type-navigation text-rose-600 hover:bg-rose-50 text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">delete</span>
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      aria-label="Global sidebar navigation"
      className={`fixed left-0 top-0 h-full ${sidebarWidth} bg-white border-r border-slate-200 z-50 flex flex-col justify-between py-4 overflow-hidden transition-[width] duration-200 ease-in-out select-none`}
    >
      <div className="flex flex-col flex-1 min-h-0 min-w-0">
        {/* Workspace Brand & Collapse/Expand Toggle */}
        <div
          className={`flex items-center pb-3 flex-shrink-0 transition-all duration-200 ease-in-out ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!isCollapsed && (
            <div className="flex flex-col min-w-0 pr-2">
              <span className="type-sidebar-title text-slate-900 truncate whitespace-nowrap">AuditCopilot</span>
            </div>
          )}
          <button
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!isCollapsed}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#000080] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000080]/30 transition cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isCollapsed ? 'chevron_right' : 'chevron_left'}
            </span>
          </button>
        </div>

        {/* New Audit Primary Action */}
        <div className="px-3 pb-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => onNewChatInWorkspace(activeWorkspaceId)}
            title="New Audit"
            aria-label="New Audit"
            className={`w-full flex items-center rounded-lg text-white type-navigation shadow-sm bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 transition cursor-pointer ${
              isCollapsed ? 'justify-center px-0 py-2' : 'justify-between px-3 py-2'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-[18px] flex-shrink-0">add</span>
              {!isCollapsed && <span className="truncate whitespace-nowrap">New Audit</span>}
            </div>
          </button>
        </div>

        {/* Scrollable Two-Section Navigation */}
        <div className="flex-1 overflow-y-auto px-3 space-y-4">
          {/* SECTION 1 — WORKSPACE */}
          <section aria-label="Workspace">
            {!isCollapsed && (
              <div className="px-1.5 pb-1.5">
                <span className="type-description font-semibold uppercase tracking-wider text-slate-400">
                  Workspace
                </span>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={onOpenCreateWorkspace}
                title="Create Workspace"
                aria-label="Create Workspace"
                className={`w-full flex items-center rounded-lg text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary-dark)] type-navigation transition cursor-pointer ${
                  isCollapsed ? 'justify-center px-0 py-2' : 'gap-2.5 px-2.5 py-1.5 text-left'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] flex-shrink-0">add</span>
                {!isCollapsed && <span className="truncate whitespace-nowrap">Create Workspace</span>}
              </button>

              <button
                type="button"
                onClick={onOpenUploadGuidelines}
                title="Upload Guidelines"
                aria-label="Upload Guidelines"
                className={`w-full flex items-center rounded-lg text-slate-700 hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary)] type-navigation transition cursor-pointer ${
                  isCollapsed ? 'justify-center px-0 py-2' : 'gap-2.5 px-2.5 py-1.5 text-left'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] flex-shrink-0">upload_file</span>
                {!isCollapsed && <span className="truncate whitespace-nowrap">Upload Guidelines</span>}
              </button>
            </div>

            {/* User-Created Workspaces */}
            {workspaces.length > 0 && (
              <div className="mt-2 space-y-1">
                {workspaces.map((ws) => {
                  const wsConvs = conversations
                    .filter((c) => c.workspace_id === ws.workspace_id)
                    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
                  const isExpanded = ws.expanded !== false;
                  const isActiveWs = activeWorkspaceId === ws.workspace_id;
                  const menuKey = `ws:${ws.workspace_id}`;
                  const isMenuOpen = openMenuKey === menuKey;

                  if (isCollapsed) {
                    return (
                      <button
                        key={ws.workspace_id}
                        type="button"
                        onClick={() => {
                          onToggleCollapse();
                          if (!isExpanded) onToggleWorkspaceExpand(ws.workspace_id);
                        }}
                        title={ws.name}
                        aria-label={`Workspace: ${ws.name}`}
                        className={`w-full flex justify-center py-2 rounded-lg transition cursor-pointer ${
                          isActiveWs
                            ? 'bg-sky-50 text-[#000080]'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-[#000080]'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">folder</span>
                      </button>
                    );
                  }

                  return (
                    <div key={ws.workspace_id} className="space-y-0.5">
                      <div
                        className={`relative group flex items-center rounded-lg px-1.5 transition ${
                          isActiveWs
                            ? 'bg-slate-100/80 text-[#000080]'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleWorkspaceExpand(ws.workspace_id)}
                          aria-expanded={isExpanded}
                          aria-label={`Toggle workspace ${ws.name}`}
                          title={ws.description || ws.name}
                          className="flex-1 min-w-0 flex items-center gap-1.5 py-1.5 text-left type-navigation cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px] text-slate-400 flex-shrink-0">
                            {isExpanded ? 'expand_more' : 'chevron_right'}
                          </span>
                          <span className="material-symbols-outlined text-[17px] text-[#000080] flex-shrink-0">
                            folder
                          </span>
                          <span className="truncate whitespace-nowrap">{ws.name}</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMoveSubmenuId(null);
                            setOpenMenuKey(isMenuOpen ? null : menuKey);
                          }}
                          aria-label={`Workspace actions for ${ws.name}`}
                          title="Workspace actions"
                          className={`w-6 h-6 rounded flex items-center justify-center flex-shrink-0 text-slate-400 hover:text-[#000080] hover:bg-slate-200/60 transition cursor-pointer ${
                            isMenuOpen
                              ? 'opacity-100 text-[#000080]'
                              : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">more_horiz</span>
                        </button>

                        {isMenuOpen && (
                          <div
                            ref={menuContainerRef}
                            role="menu"
                            aria-label={`Workspace menu for ${ws.name}`}
                            className="absolute right-1 top-full mt-1 w-44 bg-white rounded-xl shadow-lg border border-slate-200 p-1 z-[70] flex flex-col"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                closeMenus();
                                onNewChatInWorkspace(ws.workspace_id);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg type-navigation text-slate-700 hover:bg-slate-50 hover:text-[#000080] text-left cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">add_comment</span>
                              <span>Create new chat</span>
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                closeMenus();
                                onRequestRenameWorkspace(ws);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg type-navigation text-slate-700 hover:bg-slate-50 hover:text-[#000080] text-left cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">edit</span>
                              <span>Rename workspace</span>
                            </button>

                            <div className="my-1 h-px bg-slate-100" role="separator" />

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                closeMenus();
                                onRequestDeleteWorkspace(ws);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg type-navigation text-rose-600 hover:bg-rose-50 text-left cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">delete</span>
                              <span>Delete workspace</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="space-y-0.5">
                          {wsConvs.length === 0 ? (
                            <div className="pl-8 py-1 type-description text-slate-400">
                              No chats yet
                            </div>
                          ) : (
                            wsConvs.map((conv) => renderConversationRow(conv, true))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SECTION 2 — HISTORY */}
          <section aria-label="History" className="pt-2 border-t border-slate-100">
            {isCollapsed ? (
              <button
                type="button"
                onClick={() => onNewChatInWorkspace(null)}
                title="History — Start new chat"
                aria-label="History — Start new chat"
                className="w-full flex justify-center py-2 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-[#000080] transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">history</span>
              </button>
            ) : (
              <>
                <div className="px-1.5 pb-1.5 flex items-center justify-between">
                  <span className="type-description font-semibold uppercase tracking-wider text-slate-400">
                    History
                  </span>
                  <button
                    type="button"
                    onClick={() => onNewChatInWorkspace(null)}
                    title="New standalone chat"
                    aria-label="New standalone chat"
                    className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-[#000080] transition cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                  </button>
                </div>

                {historyConversations.length === 0 ? (
                  <p className="px-2 py-1 type-description text-slate-400">
                    No standalone conversations yet.
                  </p>
                ) : (
                  <div className="space-y-0.5">
                    {historyConversations.map((conv) => renderConversationRow(conv, false))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* User Footer */}
      {(isProfileLoading || user || profileError) && (
        <div ref={profileContainerRef} className="relative flex flex-col gap-2 px-3 pt-2 flex-shrink-0">
          <div className="h-px bg-slate-100 mx-1"></div>
          {isProfileLoading ? (
            <div
              className={`flex items-center ${
                isCollapsed ? 'justify-center px-0 py-2' : 'gap-2.5 px-3 py-2'
              }`}
              aria-label="Loading user profile"
              data-testid="sidebar-profile-skeleton"
            >
              <div className="w-7 h-7 rounded-full bg-slate-200 animate-pulse flex-shrink-0" />
              {!isCollapsed && (
                <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                  <div className="w-24 h-3 rounded bg-slate-200 animate-pulse" />
                  <div className="w-16 h-2.5 rounded bg-slate-100 animate-pulse" />
                </div>
              )}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-label={`Account menu for ${getDisplayName(user)}`}
                title={
                  isCollapsed
                    ? `${getDisplayName(user)}${user?.role ? ` — ${user.role}` : ''}`
                    : undefined
                }
                className={`w-full flex items-center rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition cursor-pointer ${
                  isCollapsed ? 'justify-center px-0 py-2' : 'justify-between px-3 py-2'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar user={user} size="sm" />
                  {!isCollapsed && (
                    <div className="flex flex-col items-start leading-tight min-w-0">
                      <span className="type-description font-semibold text-slate-800 truncate whitespace-nowrap max-w-full">
                        {getDisplayName(user)}
                      </span>
                      <span className="type-description text-slate-500 truncate whitespace-nowrap max-w-full">
                        {user?.role || (profileError ? 'Profile unavailable' : 'Authenticated')}
                      </span>
                    </div>
                  )}
                </div>
                {!isCollapsed && (
                  <span className="material-symbols-outlined text-[16px] text-slate-400 flex-shrink-0">
                    unfold_more
                  </span>
                )}
              </button>

              <ProfileDropdown
                user={user}
                isOpen={profileMenuOpen}
                onClose={() => setProfileMenuOpen(false)}
                onViewProfile={() => onViewProfile?.()}
                onLogout={() => onLogout?.()}
                placement="top-start"
                profileError={profileError}
                onRetryProfile={onRetryProfile}
              />
            </>
          )}
        </div>
      )}
    </aside>
  );
};
