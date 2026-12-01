import React, { useState, useRef, useEffect } from 'react';

interface PromptDockProps {
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  sidebarCollapsed: boolean;
}

export const PromptDock: React.FC<PromptDockProps> = ({
  onSendMessage,
  isLoading,
  sidebarCollapsed,
}) => {
  const [input, setInput] = useState('');
  const [showPopover, setShowPopover] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const leftOffset = sidebarCollapsed ? 'left-16' : 'left-64';

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [input]);

  // Click outside listener for popover
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setShowPopover(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput('');
    setShowPopover(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInsertTemplate = (text: string) => {
    setInput(text);
    setShowPopover(false);
    textareaRef.current?.focus();
  };

  const hasContent = input.trim().length > 0;

  return (
    <div
      className={`fixed bottom-0 ${leftOffset} right-0 px-6 pb-5 pt-3 bg-gradient-to-t from-white via-white/95 to-transparent z-40 pointer-events-auto transition-all duration-200`}
    >
      <div className="max-w-[780px] mx-auto relative">
        {/* POPUP MENU */}
        {showPopover && (
          <div
            ref={popoverRef}
            className="absolute bottom-full left-2 mb-3 w-64 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-1.5 flex flex-col gap-0.5 z-50 text-slate-800"
          >
            <button
              onClick={() =>
                handleInsertTemplate('Analyze public security headers, SSL status, and CSP directives.')
              }
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 transition group text-left"
              type="button"
            >
              <span className="material-symbols-outlined text-slate-500 group-hover:text-slate-800 text-[20px]">
                upload_file
              </span>
              <span className="text-xs font-medium text-slate-800">Upload guidelines</span>
            </button>
            <button
              onClick={() =>
                handleInsertTemplate('Generate an executive summary email of the latest website audit findings.')
              }
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 transition group text-left"
              type="button"
            >
              <span className="material-symbols-outlined text-slate-500 group-hover:text-slate-800 text-[20px]">
                mail
              </span>
              <span className="text-xs font-medium text-slate-800">Send email</span>
            </button>
          </div>
        )}

        {/* ChatGPT-Style Pure White Input Container */}
        <div className="w-full bg-white rounded-3xl border border-slate-300 shadow-md p-2.5 flex flex-col gap-1 transition focus-within:border-brand-500 focus-within:shadow-lg">
          {/* Textarea input field */}
          <div className="px-2.5 pt-1">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              className="w-full bg-transparent resize-none outline-none text-sm text-slate-800 placeholder:text-slate-400 min-h-[30px] max-h-36 py-1"
              placeholder={
                isLoading
                  ? 'AuditCopilot is running assessment...'
                  : 'Paste target company URL or ask for an audit (e.g., https://example.com)...'
              }
            />
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between pt-1 px-1">
            {/* Left side controls with '+' button */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowPopover(!showPopover)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200 transition"
                title="Attach & Features"
                type="button"
                disabled={isLoading}
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
              </button>
            </div>

            {/* Right side: Enter hint and Sky Blue Send Button (Strictly NO mic button) */}
            <div className="flex items-center gap-2">
              <span className="hidden md:inline font-mono text-[11px] text-slate-400">
                Press ↵ Enter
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
            AuditCopilot scans public headers, speed scores, and SEO tags. Fast, simple MVP report.
          </p>
        </div>
      </div>
    </div>
  );
};
