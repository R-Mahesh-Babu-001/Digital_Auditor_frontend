import React, { useRef, useEffect } from 'react';
import { Header } from '../components/layout/Header';
import { PromptDock } from '../components/chat/PromptDock';
import { ChatMessage, type Message } from '../components/chat/ChatMessage';

interface ChatViewProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  auditProgressText?: string | null;
  backendOnline: boolean;
  targetUrl: string | null;
  onSelectView: (view: 'chat' | 'split') => void;
  sidebarCollapsed: boolean;
}

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  onSendMessage,
  isLoading,
  auditProgressText,
  backendOnline,
  targetUrl,
  onSelectView,
  sidebarCollapsed,
}) => {
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const leftPadding = sidebarCollapsed ? 'pl-16' : 'pl-64';

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleChipClick = (promptText: string) => {
    onSendMessage(promptText);
  };

  return (
    <div className={`${leftPadding} flex flex-col h-screen overflow-y-auto bg-white transition-all duration-200`}>
      {/* Top Header */}
      <Header
        currentView="chat"
        onSelectView={onSelectView}
        backendOnline={backendOnline}
        targetUrl={targetUrl}
        sidebarCollapsed={sidebarCollapsed}
      />

      {/* Main Workspace Canvas */}
      <main className="relative pt-20 w-full bg-white min-h-screen">
        <div className="flex flex-col w-full relative min-h-[calc(100vh-5rem)] pb-48">
          {/* Top Status Bar */}
          <div className="w-full max-w-4xl mx-auto px-6 pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse"></span>
              <span className="font-mono text-[11px] text-slate-600 font-medium">
                Session #AUD-8829
              </span>
              <span className="text-slate-300">•</span>
              <span>Fast scan profile</span>
            </div>
            {targetUrl && (
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200">
                <span className="material-symbols-outlined text-[13px]">link</span>
                <span>{targetUrl}</span>
              </div>
            )}
          </div>

          {/* Conversational Canvas */}
          <div className="w-full max-w-[780px] mx-auto px-6 flex flex-col gap-8 mt-6">
            {/* Simple MVP Greeting Area */}
            <div className="flex flex-col items-center text-center pt-2">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mb-3 relative text-brand-500">
                <span className="material-symbols-outlined text-[28px]">neurology</span>
                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-brand-400 text-white flex items-center justify-center text-[10px]">
                  <span className="material-symbols-outlined text-[11px]">bolt</span>
                </span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">
                Audit any company website
              </h1>
              <p className="text-sm text-slate-500 max-w-lg leading-relaxed">
                Enter a website link to get a quick summary of speed, mobile readiness, SEO, and security.
              </p>

              {/* Ultra-simple MVP Prompt Chips */}
              <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
                <button
                  onClick={() => handleChipClick('Audit https://example.com')}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-brand-400 hover:text-brand-600 text-slate-700 text-xs font-medium shadow-xs hover:shadow transition"
                  type="button"
                >
                  <span className="material-symbols-outlined text-brand-500 text-[16px]">verified</span>
                  <span>Audit a website URL</span>
                </button>
                <button
                  onClick={() => handleChipClick('Check website speed & performance parameters')}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-brand-400 hover:text-brand-600 text-slate-700 text-xs font-medium shadow-xs hover:shadow transition"
                  type="button"
                >
                  <span className="material-symbols-outlined text-brand-500 text-[16px]">speed</span>
                  <span>Check website speed</span>
                </button>
                <button
                  onClick={() => handleChipClick('Review website SEO and security controls')}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-brand-400 hover:text-brand-600 text-slate-700 text-xs font-medium shadow-xs hover:shadow transition"
                  type="button"
                >
                  <span className="material-symbols-outlined text-brand-500 text-[16px]">visibility</span>
                  <span>Review SEO & security</span>
                </button>
              </div>
            </div>

            {/* Active Audit Thread Content */}
            <div className="flex flex-col gap-6">
              {messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  onOpenSplitView={() => onSelectView('split')}
                  onRunAgain={(text) => onSendMessage(text)}
                />
              ))}

              {/* Streaming/Loading Indicator */}
              {(isLoading || auditProgressText) && (
                <div className="flex gap-3.5 items-start">
                  <div className="w-8 h-8 rounded-lg bg-brand-500 flex-shrink-0 flex items-center justify-center text-white shadow-xs">
                    <span className="material-symbols-outlined text-[18px] animate-spin">
                      sync
                    </span>
                  </div>
                  <div className="flex-1 bg-white rounded-2xl border border-brand-200 shadow-sm p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-2.5 h-2.5 rounded-full bg-brand-500 animate-pulse"></span>
                      <span className="text-xs font-medium text-brand-700">
                        {auditProgressText || 'AuditCopilot is generating response...'}
                      </span>
                    </div>
                    {auditProgressText && (
                      <button
                        type="button"
                        onClick={() => onSelectView('split')}
                        className="px-2.5 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-medium transition cursor-pointer"
                      >
                        Watch Live Browser
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div ref={chatBottomRef} className="h-6" />
            </div>
          </div>
        </div>

        {/* Fixed Floating Prompt Dock at Bottom */}
        <PromptDock
          onSendMessage={onSendMessage}
          isLoading={isLoading}
          sidebarCollapsed={sidebarCollapsed}
        />
      </main>
    </div>
  );
};
