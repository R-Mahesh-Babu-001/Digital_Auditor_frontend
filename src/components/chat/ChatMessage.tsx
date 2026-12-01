import React, { useState } from 'react';
import { MarkdownRenderer } from '../MarkdownRenderer';

export interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  targetUrl?: string | null;
}

interface ChatMessageProps {
  message: Message;
  onOpenSplitView?: () => void;
  onRunAgain?: (text: string) => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  onOpenSplitView,
  onRunAgain,
}) => {
  const isUser = message.sender === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([message.text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-summary-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl rounded-tr-sm text-left">
          {message.targetUrl && (
            <div className="flex items-center gap-1.5 text-brand-600 font-medium text-xs mb-1">
              <span className="material-symbols-outlined text-[14px]">link</span>
              <span className="font-mono">{message.targetUrl}</span>
            </div>
          )}
          <p className="text-sm text-slate-800 leading-normal">{message.text}</p>
          <span className="text-[11px] text-slate-400 mt-1 block text-right">
            {message.timestamp}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3.5 items-start">
      <div className="w-8 h-8 rounded-lg bg-brand-500 flex-shrink-0 flex items-center justify-center text-white shadow-xs">
        <span className="material-symbols-outlined text-[18px]">neurology</span>
      </div>

      <div className="flex-1 flex flex-col gap-3 min-w-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">Audit Summary</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[10px] font-semibold">
              COMPLETE
            </span>
          </div>

          <div className="flex items-center gap-1 text-slate-400">
            <button
              onClick={handleCopy}
              className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-slate-100 hover:text-slate-700 transition"
              title="Copy summary"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">
                {copied ? 'check' : 'content_copy'}
              </span>
            </button>
            {onRunAgain && (
              <button
                onClick={() => onRunAgain(message.text)}
                className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-slate-100 hover:text-slate-700 transition"
                title="Run again"
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">refresh</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean Actual Response Output */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col gap-4">
          <div className="text-sm text-slate-700 leading-relaxed">
            <MarkdownRenderer content={message.text} />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-slate-100">
            <button
              onClick={handleDownload}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition flex items-center gap-1.5"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px] text-slate-500">download</span>
              <span>Download Summary</span>
            </button>
            {onOpenSplitView && (
              <button
                onClick={onOpenSplitView}
                className="px-3.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-medium transition flex items-center gap-1.5"
                type="button"
              >
                <span className="material-symbols-outlined text-[16px]">splitscreen</span>
                <span>Open in Split View</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
