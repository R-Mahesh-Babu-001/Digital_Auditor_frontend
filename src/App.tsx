import { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { ProfileModal } from './components/layout/ProfileModal';
import { ChatView } from './pages/ChatView';
import { SplitView } from './pages/SplitView';
import { type Message } from './components/chat/ChatMessage';
import type { ComposerMode } from './components/chat/PromptDock';
import { AuthModal, AuthProvider, apiFetch, useAuth } from './modules/auth';
import { useBrowser } from './modules/browser';
import { useCrawler } from './modules/crawler';
import { useAudit, type AuditStatusResponse } from './modules/audit';
import {
  useWorkspaces,
  type Conversation,
  type Workspace,
} from './modules/workspace';
import {
  useGuidelines,
  type GuidelineDocumentRecord,
} from './modules/guidelines';
import { useAttachments } from './modules/attachments';
import { CreateWorkspaceModal } from './modules/workspace/components/CreateWorkspaceModal';
import { UploadGuidelinesModal } from './modules/workspace/components/UploadGuidelinesModal';
import { RenameModal } from './modules/workspace/components/RenameModal';
import { ConfirmDialog } from './modules/workspace/components/ConfirmDialog';

const STORAGE_KEY_VIEW = 'digital_audit_current_view';
const STORAGE_KEY_SIDEBAR_COLLAPSED = 'digital_audit_sidebar_collapsed';

export function AppShell() {
  const [currentView, setCurrentView] = useState<'chat' | 'split'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_VIEW);
      return saved === 'split' ? 'split' : 'chat';
    } catch {
      return 'chat';
    }
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_SIDEBAR_COLLAPSED) === 'true';
    } catch {
      return false;
    }
  });
  const [backendOnline, setBackendOnline] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [composerMode, setComposerMode] = useState<ComposerMode>('chat');

  // Modals state
  const [showCreateWorkspace, setShowCreateWorkspace] = useState(false);
  const [showUploadGuidelines, setShowUploadGuidelines] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [renameTarget, setRenameTarget] = useState<
    | { kind: 'workspace'; item: Workspace }
    | { kind: 'conversation'; item: Conversation }
    | null
  >(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'workspace'; item: Workspace }
    | { kind: 'conversation'; item: Conversation }
    | null
  >(null);

  const {
    user,
    isAuthenticated,
    isAuthLoading,
    isProfileLoading,
    authError,
    profileError,
    login,
    register,
    logout,
    refreshProfile,
  } = useAuth();

  const {
    workspaces,
    conversations,
    historyConversations,
    activeConversation,
    activeWorkspaceId,
    createWorkspace,
    renameWorkspace,
    toggleWorkspaceExpanded,
    deleteWorkspace,
    startNewConversation,
    selectConversation,
    appendMessageToConversation,
    setConversationTargetUrl,
    renameConversation,
    moveConversationToWorkspace,
    deleteConversation,
  } = useWorkspaces(isAuthenticated);

  const {
    workspaceGuidelines,
    isUploading: isUploadingGuideline,
    uploadGuideline,
    removeGuideline,
  } = useGuidelines(activeWorkspaceId);

  const {
    attachments,
    isUploadingAttachments,
    attachmentNotice,
    attachmentError,
    uploadAttachments,
    removeAttachment,
  } = useAttachments(
    activeConversation.conversation_id,
    activeConversation.thread_id,
    activeWorkspaceId
  );

  const [selectedGuideline, setSelectedGuideline] =
    useState<GuidelineDocumentRecord | null>(null);

  // Clear selected guideline if switching workspace or if it is deleted
  const activeSelectedGuideline =
    selectedGuideline &&
    workspaceGuidelines.some(
      (g) =>
        g.document_id === selectedGuideline.document_id &&
        g.status === 'INDEXED'
    )
      ? selectedGuideline
      : null;

  const messages = activeConversation.messages;
  const targetUrl = activeConversation.target_url;

  const activeConvIdRef = useRef(activeConversation.conversation_id);
  useEffect(() => {
    activeConvIdRef.current = activeConversation.conversation_id;
  }, [activeConversation.conversation_id]);

  const {
    browserState,
    openUrl,
    refresh: refreshScreenshot,
    close: closeBrowserSession,
    reset: resetBrowserState,
  } = useBrowser();

  const {
    crawlStatus,
    crawledPages,
    reportNote,
    selectedPageId,
    selectedPageDetail,
    previewMode,
    setPreviewMode,
    liveStreamUrl,
    isStartingCrawl,
    isLoadingPage,
    isRefreshingScreenshot,
    crawlError,
    attachCrawlId,
    beginCrawl,
    selectPage,
    refreshSelectedScreenshot,
    pauseCrawl,
    resumeCrawl,
    cancelCrawl,
    resetCrawler,
  } = useCrawler();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VIEW, currentView);
    } catch {
      // Ignore
    }
  }, [currentView]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SIDEBAR_COLLAPSED, String(sidebarCollapsed));
    } catch {
      // Ignore
    }
  }, [sidebarCollapsed]);

  const handleAuditReportReady = useCallback(
    (result: AuditStatusResponse) => {
      if (!result.report_markdown) return;
      const reportMsg: Message = {
        id: `audit-${result.audit_id}`,
        sender: 'assistant',
        text: result.report_markdown,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        targetUrl: result.url,
        guidelineName: result.guideline_filename ?? null,
        citations: Array.isArray(result.citations) ? result.citations : [],
        evidenceCitations: Array.isArray(result.evidence_citations) ? result.evidence_citations : [],
      };
      appendMessageToConversation(activeConvIdRef.current, reportMsg, result.url);
      setCurrentView('chat');
    },
    [appendMessageToConversation]
  );

  const handleAuditFailed = useCallback(
    (errorMsg: string) => {
      const errMsg: Message = {
        id: `audit-err-${Date.now()}`,
        sender: 'assistant',
        text: `**Digital Audit Error:** ${errorMsg}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      appendMessageToConversation(activeConvIdRef.current, errMsg);
      setCurrentView('chat');
    },
    [appendMessageToConversation]
  );

  const { auditStatus, isAuditRunning, beginAudit, resetAudit } = useAudit({
    onReportReady: handleAuditReportReady,
    onAuditFailed: handleAuditFailed,
  });

  // Check backend health
  useEffect(() => {
    const runCheck = async () => {
      try {
        const res = await fetch('/health');
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'running') {
            setBackendOnline(true);
            return;
          }
        }
        setBackendOnline(false);
      } catch {
        setBackendOnline(false);
      }
    };
    const t = window.setTimeout(runCheck, 0);
    const interval = window.setInterval(runCheck, 10000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(interval);
    };
  }, []);

  const extractUrl = (text: string): string | null => {
    // Never rewrite explicit unsupported schemes (ftp://, file://, javascript:) into https://
    if (/\b(?:ftp|file|javascript|data|mailto|tel):/i.test(text)) {
      return null;
    }
    const urlPattern = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/i;
    const match = text.match(urlPattern);
    if (match) {
      let url = match[0];
      if (!url.includes('.')) return null;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = `https://${url}`;
      }
      return url;
    }
    return null;
  };

  const handleSendMessage = async (questionText: string) => {
    if (!questionText.trim() || isLoading) return;

    const convId = activeConversation.conversation_id;
    const convThreadId = activeConversation.thread_id;
    const detected =
      composerMode === 'audit' || questionText.trim().toLowerCase().startsWith('audit ')
        ? extractUrl(questionText)
        : null;
    const activeTarget = detected || activeConversation.target_url;

    const activeGuideline = activeSelectedGuideline;
    const userMsgId = `user-${Date.now()}`;
    const userMsg: Message = {
      id: userMsgId,
      sender: 'user',
      text: questionText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      targetUrl: activeTarget,
      guidelineName: activeGuideline ? activeGuideline.original_filename : null,
    };

    appendMessageToConversation(convId, userMsg, activeTarget);
    // Consume the explicit slash guideline invocation for this single turn
    setSelectedGuideline(null);

    if (detected) {
      setConversationTargetUrl(convId, detected);
      setCurrentView('split');
      try {
        const auditRes = await beginAudit(
          detected,
          15,
          3,
          convThreadId,
          activeGuideline?.document_id ?? null,
          activeWorkspaceId,
          convId,
          userMsgId
        );
        attachCrawlId(auditRes.crawl_id);
      } catch (err: unknown) {
        const errDetail = err instanceof Error ? err.message : 'Failed to start audit';
        handleAuditFailed(errDetail);
      }
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiFetch('/api/audit/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: questionText,
          conversation_id: convId,
          thread_id: convThreadId,
          message_id: userMsgId,
          guideline_id: activeGuideline?.document_id ?? null,
          workspace_id: activeWorkspaceId,
          mode: composerMode,
        }),
      });

      if (!response.ok) {
        let detail = `Server returned HTTP ${response.status}`;
        try {
          const errJson = await response.json();
          if (errJson?.detail) detail = String(errJson.detail);
        } catch {
          // Ignore parse error
        }
        throw new Error(detail);
      }

      const data = await response.json();
      const assistantText = data.answer || 'No response from audit agent.';

      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: assistantText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        targetUrl: activeTarget,
        guidelineName: activeGuideline?.original_filename ?? null,
        sources: Array.isArray(data.sources) ? data.sources : [],
        citations: Array.isArray(data.citations) ? data.citations : [],
        documentCitations: Array.isArray(data.document_citations)
          ? data.document_citations
          : [],
      };

      appendMessageToConversation(convId, assistantMsg, activeTarget);
    } catch (err: unknown) {
      const errDetail = err instanceof Error ? err.message : 'Connection failed';
      const errMsg: Message = {
        id: `error-${Date.now()}`,
        sender: 'assistant',
        text: `**Backend Connection Error:** ${errDetail}. Please verify that the FastAPI backend is running on port 8000.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      appendMessageToConversation(convId, errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChatInWorkspace = (workspaceId: string | null) => {
    setChatInput('');
    setIsLoading(false);
    closeBrowserSession();
    resetBrowserState();
    cancelCrawl();
    resetCrawler();
    resetAudit();
    startNewConversation(workspaceId);
    setCurrentView('chat');
  };

  const handleSelectConversation = (conversationId: string) => {
    setChatInput('');
    setIsLoading(false);
    selectConversation(conversationId);
  };

  const activeWorkspace =
    workspaces.find((w) => w.workspace_id === activeWorkspaceId) || null;

  return (
    <div className="flex w-screen h-screen bg-white overflow-hidden text-slate-900 selection:bg-brand-100 selection:text-brand-700">
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        workspaces={workspaces}
        conversations={conversations}
        historyConversations={historyConversations}
        activeConversationId={activeConversation.conversation_id}
        activeWorkspaceId={activeWorkspaceId}
        onOpenCreateWorkspace={() => setShowCreateWorkspace(true)}
        onOpenUploadGuidelines={() => setShowUploadGuidelines(true)}
        onToggleWorkspaceExpand={toggleWorkspaceExpanded}
        onSelectConversation={handleSelectConversation}
        onNewChatInWorkspace={handleNewChatInWorkspace}
        onRequestRenameWorkspace={(ws) => setRenameTarget({ kind: 'workspace', item: ws })}
        onRequestDeleteWorkspace={(ws) => setDeleteTarget({ kind: 'workspace', item: ws })}
        onRequestRenameConversation={(conv) => setRenameTarget({ kind: 'conversation', item: conv })}
        onMoveConversation={moveConversationToWorkspace}
        onRequestDeleteConversation={(conv) => setDeleteTarget({ kind: 'conversation', item: conv })}
        user={user}
        isProfileLoading={isProfileLoading}
        profileError={profileError}
        onRetryProfile={refreshProfile}
        onViewProfile={() => setShowProfileModal(true)}
        onLogout={logout}
      />

      {/* Mobile backdrop when expanded */}
      {!sidebarCollapsed && (
        <div
          className="fixed inset-0 bg-slate-900/20 z-40 sm:hidden"
          onClick={() => setSidebarCollapsed(true)}
          aria-hidden="true"
        />
      )}

      {/* Primary Workspace Shell with Single Persistent Global Top Bar */}
      <div
        className={`flex-1 flex flex-col h-screen overflow-hidden transition-[padding-left] duration-200 ease-in-out ${
          sidebarCollapsed ? 'pl-16' : 'pl-16 sm:pl-64'
        }`}
      >
        <Header
          currentView={currentView}
          onSelectView={setCurrentView}
          backendOnline={backendOnline}
          targetUrl={crawlStatus?.original_url || browserState.finalUrl || targetUrl}
        />

        <div className="flex-1 flex flex-col overflow-hidden">
          {currentView === 'chat' ? (
            <ChatView
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              auditProgressText={
                isAuditRunning
                  ? `Auditing ${targetUrl || 'website'} (${auditStatus?.status || 'crawling'}${
                      auditStatus?.coverage
                        ? ` — ${auditStatus.coverage.audited_pages}/${auditStatus.coverage.discovered_pages} pages`
                        : ''
                    })...`
                  : null
              }
              onSelectView={setCurrentView}
              sidebarCollapsed={sidebarCollapsed}
              chatInput={chatInput}
              onChatInputChange={setChatInput}
              composerMode={composerMode}
              onComposerModeChange={setComposerMode}
              guidelines={workspaceGuidelines}
              selectedGuideline={activeSelectedGuideline}
              onSelectGuideline={setSelectedGuideline}
              onOpenUploadGuidelines={() => setShowUploadGuidelines(true)}
              attachments={attachments}
              isUploadingAttachments={isUploadingAttachments}
              attachmentNotice={attachmentNotice}
              attachmentError={attachmentError}
              onUploadAttachments={uploadAttachments}
              onRemoveAttachment={removeAttachment}
            />
          ) : (
            <SplitView
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              chatInput={chatInput}
              onChatInputChange={setChatInput}
              targetUrl={crawlStatus?.original_url || browserState.finalUrl || targetUrl}
              onSelectView={setCurrentView}
              browserState={browserState}
              onRefreshScreenshot={selectedPageId ? refreshSelectedScreenshot : refreshScreenshot}
              isRefreshingCrawlScreenshot={isRefreshingScreenshot}
              onRetryBrowser={() => {
                if (targetUrl) {
                  beginCrawl(targetUrl).catch(() => openUrl(targetUrl));
                }
              }}
              crawlStatus={crawlStatus}
              crawledPages={crawledPages}
              reportNote={reportNote}
              selectedPageId={selectedPageId}
              selectedPageDetail={selectedPageDetail}
              previewMode={previewMode}
              onSetPreviewMode={setPreviewMode}
              liveStreamUrl={liveStreamUrl}
              isStartingCrawl={isStartingCrawl}
              isLoadingPage={isLoadingPage}
              crawlError={crawlError}
              onSelectCrawledPage={selectPage}
              onPauseCrawl={pauseCrawl}
              onResumeCrawl={resumeCrawl}
              onCancelCrawl={cancelCrawl}
              auditPhase={isAuditRunning ? auditStatus?.status || 'crawling' : null}
            />
          )}
        </div>
      </div>

      {/* Workspace & Guidelines Modals */}
      <CreateWorkspaceModal
        isOpen={showCreateWorkspace}
        onClose={() => setShowCreateWorkspace(false)}
        onCreate={(name, desc) => createWorkspace(name, desc)}
      />

      <UploadGuidelinesModal
        isOpen={showUploadGuidelines}
        onClose={() => setShowUploadGuidelines(false)}
        activeWorkspace={activeWorkspace}
        guidelines={workspaceGuidelines}
        isUploading={isUploadingGuideline}
        onUploadGuideline={uploadGuideline}
        onRemoveGuideline={removeGuideline}
      />

      <RenameModal
        key={
          renameTarget
            ? `${renameTarget.kind}:${
                renameTarget.kind === 'workspace'
                  ? renameTarget.item.workspace_id
                  : renameTarget.item.conversation_id
              }`
            : 'rename-closed'
        }
        isOpen={renameTarget !== null}
        title={renameTarget?.kind === 'workspace' ? 'Rename Workspace' : 'Rename Conversation'}
        label={renameTarget?.kind === 'workspace' ? 'Workspace name' : 'Conversation title'}
        initialValue={
          renameTarget
            ? renameTarget.kind === 'workspace'
              ? renameTarget.item.name
              : renameTarget.item.title
            : ''
        }
        onClose={() => setRenameTarget(null)}
        onSave={(nextVal) => {
          if (!renameTarget) return;
          if (renameTarget.kind === 'workspace') {
            renameWorkspace(renameTarget.item.workspace_id, nextVal);
          } else {
            renameConversation(renameTarget.item.conversation_id, nextVal);
          }
        }}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title={deleteTarget?.kind === 'workspace' ? 'Delete Workspace' : 'Delete Conversation'}
        message={
          deleteTarget?.kind === 'workspace'
            ? `Delete workspace "${deleteTarget.item.name}"? Its conversations will be preserved and moved back into History.`
            : `Delete conversation "${deleteTarget?.item.title || ''}"? This cannot be undone.`
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.kind === 'workspace') {
            deleteWorkspace(deleteTarget.item.workspace_id);
          } else {
            deleteConversation(deleteTarget.item.conversation_id);
          }
        }}
      />

      <AuthModal
        isOpen={!isAuthenticated}
        isLoading={isAuthLoading}
        error={authError}
        onLogin={login}
        onRegister={register}
      />

      <ProfileModal
        isOpen={showProfileModal && isAuthenticated}
        user={user}
        onClose={() => setShowProfileModal(false)}
        onLogout={logout}
      />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

export default App;
