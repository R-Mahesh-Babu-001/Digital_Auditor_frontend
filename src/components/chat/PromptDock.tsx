import React, { useState, useRef, useEffect, useMemo } from 'react';
import type { GuidelineDocumentRecord } from '../../modules/guidelines';
import type { ChatAttachmentRecord } from '../../modules/attachments';

const ATTACHMENT_ACCEPT =
  '.pdf,.docx,.doc,.txt,.md,.markdown,.csv,.json,.xlsx,.xls,.pptx,.ppt,.html,.htm,.rtf,.odt';

export type ComposerMode = 'chat' | 'audit';

interface PromptDockProps {
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  sidebarCollapsed: boolean;
  inputValue: string;
  onInputChange: (value: string) => void;
  mode?: ComposerMode;
  onModeChange?: (mode: ComposerMode) => void;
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

export const PromptDock: React.FC<PromptDockProps> = ({
  onSendMessage,
  isLoading,
  sidebarCollapsed,
  inputValue,
  onInputChange,
  mode = 'chat',
  onModeChange,
  guidelines = [],
  selectedGuideline = null,
  onSelectGuideline,
  onOpenUploadGuidelines,
  attachments = [],
  isUploadingAttachments = false,
  attachmentNotice = null,
  attachmentError = null,
  onUploadAttachments,
  onRemoveAttachment,
}) => {
  const [slashDismissed, setSlashDismissed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const slashMenuRef = useRef<HTMLDivElement>(null);

  const leftOffset = sidebarCollapsed ? 'left-16' : 'left-16 sm:left-64';

  const isSlashMode = inputValue.startsWith('/') && !slashDismissed;
  const slashQuery = isSlashMode ? inputValue.slice(1).trim().toLowerCase() : '';

  const filteredGuidelines = useMemo(() => {
    if (!isSlashMode) return [];
    if (!slashQuery) return guidelines;
    return guidelines.filter((g) =>
      g.original_filename.toLowerCase().includes(slashQuery)
    );
  }, [guidelines, isSlashMode, slashQuery]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [inputValue]);

  // Click outside listener for slash dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (slashMenuRef.current && !slashMenuRef.current.contains(e.target as Node)) {
        setSlashDismissed(true);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSlashGuideline = (doc: GuidelineDocumentRecord) => {
    if (doc.status !== 'INDEXED') return;
    onSelectGuideline?.(doc);
    onInputChange('');
    setSlashDismissed(false);
    setActiveIndex(0);
    textareaRef.current?.focus();
  };

  const handleAttachmentFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (files.length === 0 || !onUploadAttachments) return;
    await onUploadAttachments(files);
    textareaRef.current?.focus();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim() || isLoading) return;
    onSendMessage(inputValue.trim());
    onInputChange('');
    setSlashDismissed(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isSlashMode) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filteredGuidelines.length > 0) {
          setActiveIndex((prev) => (prev + 1) % filteredGuidelines.length);
        }
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filteredGuidelines.length > 0) {
          setActiveIndex((prev) =>
            (prev - 1 + filteredGuidelines.length) % filteredGuidelines.length
          );
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSlashDismissed(true);
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        const clampedIdx =
          filteredGuidelines.length > 0
            ? Math.min(activeIndex, filteredGuidelines.length - 1)
            : -1;
        const chosen = clampedIdx >= 0 ? filteredGuidelines[clampedIdx] : undefined;
        if (chosen && chosen.status === 'INDEXED') {
          e.preventDefault();
          handleSelectSlashGuideline(chosen);
          return;
        }
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInputChanged = (nextVal: string) => {
    if (nextVal.startsWith('/')) {
      setSlashDismissed(false);
      setActiveIndex(0);
    }
    onInputChange(nextVal);
  };

  const hasContent = inputValue.trim().length > 0;

  return (
    <div
      className={`fixed bottom-0 ${leftOffset} right-0 px-6 pb-5 pt-3 bg-gradient-to-t from-white via-white/95 to-transparent z-30 pointer-events-auto transition-[left] duration-200 ease-in-out`}
    >
      <div className="max-w-[780px] mx-auto relative">
        {/* SLASH COMMAND GUIDELINE DROPDOWN */}
        {isSlashMode && (
          <div
            ref={slashMenuRef}
            role="listbox"
            aria-label="Select audit guideline"
            className="absolute bottom-full left-0 right-0 mb-3 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-2 z-50 text-slate-800 max-h-64 overflow-y-auto"
          >
            <div className="px-2.5 py-1 type-description font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Select Guideline ({filteredGuidelines.length})</span>
              <span className="font-mono text-[10px]">↑↓ Enter • Esc</span>
            </div>

            {guidelines.length === 0 ? (
              <div className="px-3 py-3 flex items-center justify-between gap-3">
                <span className="type-description text-slate-500">
                  No guidelines uploaded for this context yet.
                </span>
                {onOpenUploadGuidelines && (
                  <button
                    type="button"
                    onClick={() => {
                      onInputChange('');
                      onOpenUploadGuidelines();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#000080] text-white type-description font-medium hover:bg-[#000066] transition cursor-pointer"
                  >
                    Upload guidelines
                  </button>
                )}
              </div>
            ) : filteredGuidelines.length === 0 ? (
              <div className="px-3 py-2.5 type-description text-slate-500">
                No guidelines matching "{slashQuery}".
              </div>
            ) : (
              <div className="flex flex-col gap-0.5 mt-1">
                {filteredGuidelines.map((doc, idx) => {
                  const isIndexed = doc.status === 'INDEXED';
                  const isHighlighted =
                    idx === Math.min(activeIndex, filteredGuidelines.length - 1);
                  return (
                    <button
                      key={doc.document_id}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      disabled={!isIndexed}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectSlashGuideline(doc)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition ${
                        isIndexed ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'
                      } ${isHighlighted ? 'bg-slate-100' : 'hover:bg-slate-50'}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="material-symbols-outlined text-[18px] text-[#000080] flex-shrink-0">
                          description
                        </span>
                        <div className="min-w-0">
                          <div className="type-navigation text-slate-800 truncate">
                            /{doc.original_filename}
                          </div>
                          <div className="type-description text-slate-400">
                            {isIndexed
                              ? `${doc.chunk_count} indexed chunks`
                              : doc.error_message || `Status: ${doc.status}`}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono border flex-shrink-0 ${
                          doc.status === 'INDEXED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : doc.status === 'FAILED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-sky-50 text-sky-700 border-sky-200'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Hidden Native OS File Picker for Direct Chat Attachments */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ATTACHMENT_ACCEPT}
          onChange={handleAttachmentFilesSelected}
          className="hidden"
          aria-label="Attach chat documents"
        />

        {/* ChatGPT-Style Pure White Input Container */}
        <div className="w-full bg-white rounded-3xl border border-slate-300 shadow-md p-2.5 flex flex-col gap-1 transition focus-within:border-brand-500 focus-within:shadow-lg">
          {/* Active Guideline Pill & Chat Attachments Strip */}
          {(selectedGuideline || attachments.length > 0 || isUploadingAttachments || attachmentNotice || attachmentError) && (
            <div className="px-2.5 pt-1 flex flex-wrap items-center gap-1.5">
              {selectedGuideline && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 type-description font-medium">
                  <span className="material-symbols-outlined text-[14px]">description</span>
                  <span className="truncate max-w-[260px]">
                    /{selectedGuideline.original_filename}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectGuideline?.(null)}
                    aria-label="Clear selected guideline"
                    title="Clear selected guideline"
                    className="ml-0.5 rounded-full hover:bg-brand-100 p-0.5 text-brand-600 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[13px]">close</span>
                  </button>
                </span>
              )}

              {attachments.map((att) => (
                <span
                  key={att.attachment_id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border type-description ${
                    att.status === 'FAILED'
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                  title={
                    att.status === 'INDEXED'
                      ? `${att.original_filename} (${att.chunk_count} chunks)`
                      : att.error_message || att.status
                  }
                >
                  <span className="material-symbols-outlined text-[14px] text-slate-500">
                    attach_file
                  </span>
                  <span className="truncate max-w-[180px] font-medium">
                    {att.original_filename}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {att.status === 'INDEXED' ? `${att.chunk_count}c` : att.status}
                  </span>
                  {onRemoveAttachment && (
                    <button
                      type="button"
                      onClick={() => onRemoveAttachment(att.attachment_id)}
                      aria-label={`Remove ${att.original_filename}`}
                      className="rounded-full hover:bg-slate-200 p-0.5 text-slate-500 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[13px]">close</span>
                    </button>
                  )}
                </span>
              ))}

              {isUploadingAttachments && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 type-description">
                  <span className="material-symbols-outlined text-[13px] animate-spin">sync</span>
                  <span>Processing attachments...</span>
                </span>
              )}

              {!isUploadingAttachments && attachmentNotice && (
                <span className="type-description text-emerald-700 px-1">
                  {attachmentNotice}
                </span>
              )}

              {attachmentError && (
                <span className="type-description text-rose-700 px-1">
                  {attachmentError}
                </span>
              )}
            </div>
          )}

          {/* Textarea input field */}
          <div className="px-2.5 pt-1">
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputValue}
              onChange={(e) => handleInputChanged(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              className="w-full bg-transparent !border-0 !outline-none !ring-0 !shadow-none focus:!border-0 focus:!outline-none focus:!ring-0 resize-none type-body text-slate-800 placeholder:text-slate-400 min-h-[30px] max-h-36 py-1"
              placeholder={
                isLoading
                  ? 'AuditCopilot is running assessment...'
                  : selectedGuideline
                  ? `Ask a question about ${selectedGuideline.original_filename}...`
                  : mode === 'audit'
                  ? 'Website URL required to run audit (e.g., https://example.com)...'
                  : 'Paste a URL to audit, attach files with +, or type / for guidelines...'
              }
            />
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between pt-1 px-1">
            {/* Left side controls with direct-upload '+' button and Chat / Audit toggle */}
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200 transition cursor-pointer flex-shrink-0"
                title="Attach documents to this chat"
                aria-label="Attach documents to this chat"
                type="button"
                disabled={isLoading || isUploadingAttachments}
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
              </button>

              <div
                className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 p-0.5 flex-shrink-0"
                role="group"
                aria-label="Composer mode"
              >
                <button
                  type="button"
                  onClick={() => onModeChange?.('chat')}
                  aria-pressed={mode === 'chat'}
                  disabled={isLoading}
                  className={`px-3 py-1 rounded-full text-xs leading-none transition cursor-pointer ${
                    mode === 'chat'
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 font-medium'
                  }`}
                >
                  Chat
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange?.('audit')}
                  aria-pressed={mode === 'audit'}
                  disabled={isLoading}
                  className={`px-3 py-1 rounded-full text-xs leading-none transition cursor-pointer ${
                    mode === 'audit'
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 font-medium'
                  }`}
                >
                  Audit
                </button>
              </div>
            </div>

            {/* Right side: Enter hint and Sky Blue Send Button */}
            <div className="flex items-center gap-2">
              <span className="hidden md:inline font-mono text-[11px] text-slate-400">
                Type / for guidelines • ↵ Enter
              </span>
              <button
                onClick={() => handleSubmit()}
                disabled={!hasContent || isLoading}
                className={`w-8 h-8 rounded-full text-white flex items-center justify-center transition shadow-sm active:scale-95 ${
                  hasContent && !isLoading
                    ? 'bg-brand-500 hover:bg-brand-600 cursor-pointer'
                    : 'bg-slate-300 cursor-not-allowed'
                }`}
                title="Run Audit"
                type="button"
              >
                {isLoading ? (
                  <span className="material-symbols-outlined text-[18px] animate-spin">
                    sync
                  </span>
                ) : (
                  <span className="material-symbols-outlined text-[18px]">arrow_upward</span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Subtle Legal Footer Note */}
        <div className="text-center mt-2">
          <p className="text-[11px] text-slate-400">
            AuditCopilot scans public headers, speed scores, SEO tags, and uploaded audit guidelines.
          </p>
        </div>
      </div>
    </div>
  );
};
