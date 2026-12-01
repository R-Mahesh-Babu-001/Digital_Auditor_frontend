import { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { ChatView } from './pages/ChatView';
import { SplitView } from './pages/SplitView';
import { type Message } from './components/chat/ChatMessage';
import { useBrowser } from './modules/browser';
import { useCrawler } from './modules/crawler';
import { useAudit, type AuditStatusResponse } from './modules/audit';

const STORAGE_KEY_MESSAGES = 'digital_audit_chat_messages';
const STORAGE_KEY_VIEW = 'digital_audit_current_view';
const STORAGE_KEY_TARGET_URL = 'digital_audit_target_url';

export function App() {
  const [currentView, setCurrentView] = useState<'chat' | 'split'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_VIEW);
      return saved === 'split' ? 'split' : 'chat';
    } catch {
      return 'chat';
    }
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [targetUrl, setTargetUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_TARGET_URL) || null;
    } catch {
      return null;
    }
  });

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

  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MESSAGES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    return [];
  });

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
    } catch {
      // Ignore
    }
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VIEW, currentView);
    } catch {
      // Ignore
    }
  }, [currentView]);

  useEffect(() => {
    try {
      if (targetUrl) {
        localStorage.setItem(STORAGE_KEY_TARGET_URL, targetUrl);
      } else {
        localStorage.removeItem(STORAGE_KEY_TARGET_URL);
      }
    } catch {
      // Ignore
    }
  }, [targetUrl]);

  const handleAuditReportReady = useCallback((result: AuditStatusResponse) => {
    if (!result.report_markdown) return;
    const reportMsg: Message = {
      id: `audit-${result.audit_id}`,
      sender: 'assistant',
      text: result.report_markdown,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      targetUrl: result.url,
    };
    setMessages((prev) => [...prev, reportMsg]);
    setCurrentView('chat');
  }, []);

  const handleAuditFailed = useCallback((errorMsg: string) => {
    const errMsg: Message = {
      id: `audit-err-${Date.now()}`,
      sender: 'assistant',
      text: `**Digital Audit Error:** ${errorMsg}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, errMsg]);
    setCurrentView('chat');
  }, []);

  const {
    auditStatus,
    isAuditRunning,
    beginAudit,
    resetAudit,
  } = useAudit({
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

  // Helper to extract URL from text if present
  const extractUrl = (text: string): string | null => {
    const urlPattern = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/i;
    const match = text.match(urlPattern);
    if (match) {
      let url = match[0];
      // Filter out common false positives like filenames or acronyms without dots
      if (!url.includes('.')) return null;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = `https://${url}`;
      }
      return url;
    }
    return null;
  };

  // Send message to FastAPI backend: URL triggers full backend-driven audit; text triggers general chat
  const handleSendMessage = async (questionText: string) => {
    if (!questionText.trim() || isLoading) return;

    const detected = extractUrl(questionText);
    const activeTarget = detected || targetUrl;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: questionText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      targetUrl: activeTarget,
    };

    setMessages((prev) => [...prev, userMsg]);

    if (detected) {
      setTargetUrl(detected);
      setCurrentView('split');
      try {
        const auditRes = await beginAudit(detected);
        attachCrawlId(auditRes.crawl_id);
      } catch (err: unknown) {
        const errDetail = err instanceof Error ? err.message : 'Failed to start audit';
        handleAuditFailed(errDetail);
      }
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/audit/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: questionText }),
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const data = await response.json();
      const assistantText = data.answer || 'No response from audit agent.';

      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: assistantText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        targetUrl: activeTarget,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const errDetail = err instanceof Error ? err.message : 'Connection failed';
      const errMsg: Message = {
        id: `error-${Date.now()}`,
        sender: 'assistant',
        text: `**Backend Connection Error:** ${errDetail}. Please verify that the FastAPI backend is running on port 8000.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewAudit = () => {
    setMessages([]);
    setTargetUrl(null);
    closeBrowserSession();
    resetBrowserState();
    cancelCrawl();
    resetCrawler();
    resetAudit();
    try {
      localStorage.removeItem(STORAGE_KEY_MESSAGES);
      localStorage.removeItem(STORAGE_KEY_TARGET_URL);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="flex w-screen h-screen bg-white overflow-hidden text-slate-900 selection:bg-brand-100 selection:text-brand-700">
      {/* Reusable Sidebar (Reference A: w-64 in Chat, Reference B: w-60 in Split) */}
      <Sidebar
        currentView={currentView}
        onSelectView={setCurrentView}
        onNewAudit={handleNewAudit}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Primary Views */}
      <div className="flex-1 h-screen overflow-hidden">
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
            backendOnline={backendOnline}
            targetUrl={browserState.finalUrl || targetUrl}
            onSelectView={setCurrentView}
            sidebarCollapsed={sidebarCollapsed}
          />
        ) : (
          <SplitView
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            backendOnline={backendOnline}
            targetUrl={crawlStatus?.original_url || browserState.finalUrl || targetUrl}
            onSelectView={setCurrentView}
            sidebarCollapsed={sidebarCollapsed}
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
  );
}

export default App;
