import React, { useEffect, useRef, useState } from 'react';
import { MarkdownRenderer } from '../MarkdownRenderer';
import type {
  ChatSourceReference,
  CitationReference,
  EvidenceCitationReference,
} from '../../modules/guidelines';
import type { DocumentCitationReference } from '../../modules/attachments';

export interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  targetUrl?: string | null;
  guidelineName?: string | null;
  sources?: ChatSourceReference[];
  citations?: CitationReference[];
  evidenceCitations?: EvidenceCitationReference[];
  documentCitations?: DocumentCitationReference[];
}

interface ChatMessageProps {
  message: Message;
  onOpenSplitView?: () => void;
  onRunAgain?: (text: string) => void;
}

interface ToolbarIconButtonProps {
  icon: string;
  label: string;
  onClick: () => void;
  active?: boolean;
  hideTooltip?: boolean;
  ariaExpanded?: boolean;
  ariaHasPopup?: 'menu' | boolean;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
}

const ToolbarIconButton: React.FC<ToolbarIconButtonProps> = ({
  icon,
  label,
  onClick,
  active = false,
  hideTooltip = false,
  ariaExpanded,
  ariaHasPopup,
  buttonRef,
}) => (
  <div className="relative group inline-flex">
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={ariaExpanded}
      aria-haspopup={ariaHasPopup}
      className={`w-7 h-7 rounded-md flex items-center justify-center bg-transparent hover:bg-slate-100 hover:text-[#000080] active:text-[#000080] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000080]/30 transition cursor-pointer ${
        active ? 'text-[#000080] bg-slate-100' : 'text-slate-500'
      }`}
    >
      <span className="material-symbols-outlined text-[16px]">{icon}</span>
    </button>
    {!hideTooltip && (
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 shadow-sm type-description text-slate-700 whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 z-20"
      >
        {label}
      </span>
    )}
  </div>
);

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  onOpenSplitView,
  onRunAgain,
}) => {
  const isUser = message.sender === 'user';
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const shareContainerRef = useRef<HTMLDivElement>(null);
  const shareButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!shareOpen) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (shareContainerRef.current && !shareContainerRef.current.contains(e.target as Node)) {
        setShareOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShareOpen(false);
        shareButtonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [shareOpen]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleShare = () => {
    if (!shareOpen && shareButtonRef.current) {
      const rect = shareButtonRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 160 && rect.top > 160);
    }
    setShareOpen((prev) => !prev);
  };

  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    'Digital Audit Copilot - Shared Response'
  )}&body=${encodeURIComponent(message.text)}`;

  const handleSendViaEmail = () => {
    setShareOpen(false);
    const link = document.createElement('a');
    link.href = mailtoHref;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
            <div className="flex items-center gap-1.5 text-brand-600 type-description font-medium mb-1">
              <span className="material-symbols-outlined text-[14px] flex-shrink-0">link</span>
              <span className="font-mono">{message.targetUrl}</span>
            </div>
          )}
          <p className="type-body text-slate-800">{message.text}</p>
          <span className="type-description font-mono text-slate-400 mt-1 block text-right">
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

      <div className="flex-1 flex flex-col gap-2 min-w-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="type-section-heading text-slate-900">Audit Summary</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 type-description font-mono font-medium">
              COMPLETE
            </span>
          </div>

          {onRunAgain && (
            <button
              onClick={() => onRunAgain(message.text)}
              className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
              title="Run again"
              aria-label="Run again"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
            </button>
          )}
        </div>

        {/* Clean Assistant Response Bubble */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          {message.guidelineName && (
            <div className="mb-3 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 type-description font-medium">
              <span className="material-symbols-outlined text-[13px]">description</span>
              <span>Guideline: {message.guidelineName}</span>
            </div>
          )}
          <div className="type-body text-slate-700">
            <MarkdownRenderer
              content={message.text}
              disableLinks={Boolean(
                message.guidelineName ||
                  (message.citations && message.citations.length > 0) ||
                  (message.documentCitations && message.documentCitations.length > 0)
              )}
            />
          </div>
          {((message.citations && message.citations.length > 0) ||
            (message.evidenceCitations && message.evidenceCitations.length > 0) ||
            (message.documentCitations && message.documentCitations.length > 0)) ? (
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-3">
              {message.documentCitations && message.documentCitations.length > 0 && (
                <div>
                  <div className="type-description font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Attached Document Citations ({message.documentCitations.length})
                  </div>
                  <div className="space-y-1.5">
                    {message.documentCitations.map((docCite) => (
                      <details
                        key={docCite.citation_id}
                        className="rounded-lg border border-slate-200/80 bg-slate-50/60 px-3 py-1.5"
                      >
                        <summary className="type-description text-slate-700 cursor-pointer flex items-center gap-2 list-none">
                          <span className="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-700 font-mono text-[11px] font-semibold">
                            [{docCite.citation_id}]
                          </span>
                          <span className="font-medium text-slate-800">{docCite.original_filename}</span>
                          {docCite.section && <span className="text-slate-500">• {docCite.section}</span>}
                          <span className="text-slate-400">• {docCite.location}</span>
                        </summary>
                        <p className="mt-1.5 pt-1.5 border-t border-slate-200/60 type-description text-slate-600 whitespace-pre-wrap">
                          {docCite.excerpt}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              )}
              {message.citations && message.citations.length > 0 && (
                <div>
                  <div className="type-description font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Guideline Citations ({message.citations.length})
                  </div>
                  <div className="space-y-1.5">
                    {message.citations.map((cite) => (
                      <details
                        key={cite.citation_id}
                        className="rounded-lg border border-slate-200/80 bg-slate-50/60 px-3 py-1.5"
                      >
                        <summary className="type-description text-slate-700 cursor-pointer flex items-center gap-2 list-none">
                          <span className="px-1.5 py-0.5 rounded bg-brand-50 border border-brand-200 text-brand-700 font-mono text-[11px] font-semibold">
                            [{cite.citation_id}]
                          </span>
                          <span className="font-medium text-slate-800">{cite.original_filename}</span>
                          {cite.section && <span className="text-slate-500">• {cite.section}</span>}
                          <span className="text-slate-400">• {cite.location}</span>
                        </summary>
                        <p className="mt-1.5 pt-1.5 border-t border-slate-200/60 type-description text-slate-600 whitespace-pre-wrap">
                          {cite.excerpt}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              )}

              {message.evidenceCitations && message.evidenceCitations.length > 0 && (
                <div>
                  <div className="type-description font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Website Audit Evidence ({message.evidenceCitations.length})
                  </div>
                  <div className="space-y-1.5">
                    {message.evidenceCitations.map((ev) => (
                      <details
                        key={ev.citation_id}
                        className="rounded-lg border border-slate-200/80 bg-slate-50/60 px-3 py-1.5"
                      >
                        <summary className="type-description text-slate-700 cursor-pointer flex items-center gap-2 list-none">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-[11px] font-semibold">
                            [{ev.citation_id}]
                          </span>
                          <span className="font-mono text-slate-700 break-all">{ev.url}</span>
                          {ev.category && <span className="text-slate-500">• {ev.category}</span>}
                        </summary>
                        <div className="mt-1.5 pt-1.5 border-t border-slate-200/60 type-description text-slate-600 space-y-0.5">
                          <div><strong>Observed:</strong> {ev.observed_value}</div>
                          <div><strong>Reference:</strong> {ev.evidence_ref}</div>
                          <div><strong>Capture:</strong> {ev.capture_context}</div>
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            message.sources &&
            message.sources.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-100">
                <div className="type-description font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Sources ({message.sources.length})
                </div>
                <ul className="space-y-1">
                  {message.sources.map((src) => (
                    <li
                      key={src.chunk_id}
                      className="type-description text-slate-600 flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[13px] text-slate-400">
                        bookmark
                      </span>
                      <span className="font-medium text-slate-700">{src.original_filename}</span>
                      {src.source_location ? (
                        <span>• {src.source_location}</span>
                      ) : (
                        <>
                          {src.page_number != null && <span>• Page {src.page_number}</span>}
                          {src.section_title && <span>• {src.section_title}</span>}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )
          )}
        </div>

        {/* Minimal Icon-Only Assistant Action Toolbar Below Bubble */}
        <div
          className="flex items-center gap-1 pl-1"
          role="toolbar"
          aria-label="Assistant response actions"
        >
          <ToolbarIconButton
            icon={copied ? 'check' : 'content_copy'}
            label={copied ? 'Copied' : 'Copy'}
            onClick={handleCopy}
            active={copied}
          />

          {/* Share Icon + Anchored Dropdown */}
          <div ref={shareContainerRef} className="relative inline-flex">
            <ToolbarIconButton
              icon="share"
              label="Share"
              onClick={handleToggleShare}
              active={shareOpen}
              hideTooltip={shareOpen}
              ariaExpanded={shareOpen}
              ariaHasPopup="menu"
              buttonRef={shareButtonRef}
            />

            {shareOpen && (
              <div
                role="menu"
                aria-label="Share response options"
                className={`absolute left-0 ${
                  openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                } w-56 bg-white rounded-xl shadow-lg border border-slate-200/90 p-1.5 flex flex-col z-50`}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleSendViaEmail}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-slate-700 hover:bg-slate-50 hover:text-[#000080] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000080]/30 transition text-left cursor-pointer group"
                >
                  <span className="material-symbols-outlined text-[16px] text-slate-500 group-hover:text-[#000080] flex-shrink-0">
                    mail
                  </span>
                  <span className="type-navigation">Send via email</span>
                </button>

                <div className="my-1 h-px bg-slate-100" role="separator" />

                <button
                  type="button"
                  role="menuitem"
                  disabled
                  aria-disabled="true"
                  className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-slate-400 cursor-not-allowed opacity-80 text-left select-none"
                >
                  <span className="material-symbols-outlined text-[16px] text-slate-400 mt-0.5 flex-shrink-0">
                    add
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className="type-navigation text-slate-400">More sharing options</span>
                    <span className="type-description text-slate-400">Not available</span>
                  </div>
                </button>
              </div>
            )}
          </div>

          <ToolbarIconButton
            icon="download"
            label="Download"
            onClick={handleDownload}
          />
          {onOpenSplitView && (
            <ToolbarIconButton
              icon="splitscreen"
              label="Split View"
              onClick={onOpenSplitView}
            />
          )}
        </div>
      </div>
    </div>
  );
};
