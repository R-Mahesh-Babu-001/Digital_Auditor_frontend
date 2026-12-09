import React, { useRef, useEffect } from 'react';
import { PromptDock, type ComposerMode } from '../components/chat/PromptDock';
import { ChatMessage, type Message } from '../components/chat/ChatMessage';
import type { GuidelineDocumentRecord } from '../modules/guidelines';
import type { ChatAttachmentRecord } from '../modules/attachments';

interface ChatViewProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  auditProgressText?: string | null;
  onSelectView: (view: 'chat' | 'split') => void;
  sidebarCollapsed: boolean;
  chatInput: string;
  onChatInputChange: (value: string) => void;
  composerMode?: ComposerMode;
  onComposerModeChange?: (mode: ComposerMode) => void;
  guidelines?: GuidelineDocumentRecord[];
  selectedGuideline?: GuidelineDocumentRecord | null;
  onSelectGuideline?: (doc: GuidelineDocumentRecord | null) => void;
  onOpenUploadGuidelines?: () => void;
  attachments?: ChatAttachmentRecord[];
  isUploadingAttachments?: boolean;
  attachmentNotice?: string | null;
  attachmentError?: string | null;
  onUploadAttachments?: (files: File[]) => Promise<void>;
  onRemoveAttachment?: (attachmentId: string) => Promise<void>;
}

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  onSendMessage,
  isLoading,
  auditProgressText,
  onSelectView,
  sidebarCollapsed,
  chatInput,
  onChatInputChange,
  composerMode = 'chat',
  onComposerModeChange,
  guidelines,
  selectedGuideline,
  onSelectGuideline,
  onOpenUploadGuidelines,
  attachments,
  isUploadingAttachments,
  attachmentNotice,
  attachmentError,
  onUploadAttachments,
  onRemoveAttachment,
}) => {
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleChipClick = (promptText: string) => {
    onSendMessage(promptText);
  };

  const hasSubmittedUserMessage = messages.some((message) => message.sender === 'user');
  const showWelcome = !hasSubmittedUserMessage;

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-white">
      {/* Main Workspace Canvas */}
      <main className="relative pt-6 w-full bg-white flex-1 flex flex-col">
        {showWelcome ? (
          <div className="flex-1 flex items-center justify-center px-6 pb-36">
            <div className="w-full max-w-[780px] mx-auto flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mb-3 relative text-brand-500">
                <span className="material-symbols-outlined text-[28px]">neurology</span>
                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-brand-400 text-white flex items-center justify-center text-[10px]">
                  <span className="material-symbols-outlined text-[11px]">bolt</span>
                </span>
              </div>
              <h1 className="type-main-heading text-slate-900 mb-2">
                Audit any company website
              </h1>
              <p className="type-body text-slate-500 max-w-lg">
                Enter a website link to get a quick summary of speed, mobile readiness, SEO, and security.
              </p>

              {/* Audit Suggestion Chips */}
              <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
                <button
                  onClick={() => handleChipClick('Audit https://example.com')}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-brand-400 hover:text-brand-600 text-slate-700 type-card-label shadow-xs hover:shadow transition cursor-pointer"
                  type="button"
                >
                  <span className="material-symbols-outlined text-brand-500 text-[16px]">verified</span>
                  <span>Audit a website URL</span>
                </button>
                <button
                  onClick={() => handleChipClick('Check website speed & performance parameters')}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-brand-400 hover:text-brand-600 text-slate-700 type-card-label shadow-xs hover:shadow transition cursor-pointer"
                  type="button"
                >
                  <span className="material-symbols-outlined text-brand-500 text-[16px]">speed</span>
                  <span>Check website speed</span>
                </button>
                <button
                  onClick={() => handleChipClick('Review website SEO and security controls')}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-brand-400 hover:text-brand-600 text-slate-700 type-card-label shadow-xs hover:shadow transition cursor-pointer"
                  type="button"
                >
                  <span className="material-symbols-outlined text-brand-500 text-[16px]">visibility</span>
                  <span>Review SEO &amp; security</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col w-full relative flex-1 pb-48">
            {/* Conversational Canvas */}
            <div className="w-full max-w-[780px] mx-auto px-6 flex flex-col gap-6">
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
                        <span className="type-description text-brand-700 font-medium">
                          {auditProgressText || 'AuditCopilot is generating response...'}
                        </span>
                      </div>
                      {auditProgressText && (
                        <button
                          type="button"
                          onClick={() => onSelectView('split')}
                          className="px-2.5 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 type-description font-medium transition cursor-pointer"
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
        )}

        {/* Fixed Floating Prompt Dock at Bottom */}
        <PromptDock
          onSendMessage={onSendMessage}
          isLoading={isLoading}
          sidebarCollapsed={sidebarCollapsed}
          inputValue={chatInput}
          onInputChange={onChatInputChange}
          mode={composerMode}
          onModeChange={onComposerModeChange}
          guidelines={guidelines}
          selectedGuideline={selectedGuideline}
          onSelectGuideline={onSelectGuideline}
          onOpenUploadGuidelines={onOpenUploadGuidelines}
          attachments={attachments}
          isUploadingAttachments={isUploadingAttachments}
          attachmentNotice={attachmentNotice}
          attachmentError={attachmentError}
          onUploadAttachments={onUploadAttachments}
          onRemoveAttachment={onRemoveAttachment}
        />
      </main>
    </div>
  );
};
