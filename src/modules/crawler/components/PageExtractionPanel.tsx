import React, { useState } from 'react';
import type { PageDetail } from '../types';

interface PageExtractionPanelProps {
  page: PageDetail | null;
  isLoading: boolean;
}

export const PageExtractionPanel: React.FC<PageExtractionPanelProps> = ({
  page,
  isLoading,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'headings' | 'content' | 'links' | 'html'>('overview');

  if (isLoading) {
    return (
      <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex items-center gap-2 text-xs text-slate-600">
        <span className="material-symbols-outlined text-[16px] animate-spin text-sky-600">sync</span>
        <span>Loading extracted page data...</span>
      </div>
    );
  }

  if (!page) {
    return null;
  }

  return (
    <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <span className="type-description font-semibold text-slate-700 uppercase tracking-wider">
          Extracted Page Data
        </span>
        {page.language && (
          <span className="type-description font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
            lang: {page.language}
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 bg-slate-50/50 type-description font-medium">
        {(['overview', 'headings', 'content', 'links', 'html'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-1.5 px-2 capitalize transition cursor-pointer ${
              activeTab === tab
                ? 'bg-white text-sky-700 border-b-2 border-sky-600 font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="p-3 max-h-64 overflow-y-auto text-xs space-y-2.5">
        {activeTab === 'overview' && (
          <div className="space-y-2">
            <div>
              <div className="type-description font-medium text-slate-400 uppercase">Title</div>
              <div className="type-body text-slate-900 font-medium">{page.page_title || '—'}</div>
            </div>
            <div>
              <div className="type-description font-medium text-slate-400 uppercase">Final URL</div>
              <div className="type-description font-mono text-slate-700 break-all">{page.final_url}</div>
            </div>
            {page.canonical_url && (
              <div>
                <div className="type-description font-medium text-slate-400 uppercase">Canonical URL</div>
                <div className="type-description font-mono text-slate-700 break-all">{page.canonical_url}</div>
              </div>
            )}
            {page.page_description && (
              <div>
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Description</div>
                <div className="text-slate-700 leading-relaxed">{page.page_description}</div>
              </div>
            )}
            {page.robots_meta && (
              <div>
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Robots Meta</div>
                <div className="text-slate-700 font-mono text-[11px]">{page.robots_meta}</div>
              </div>
            )}
            {(page.metadata.og_title || page.metadata.twitter_card) && (
              <div className="pt-1 border-t border-slate-100 space-y-1">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Social Metadata</div>
                {page.metadata.og_title && (
                  <div className="text-[11px] text-slate-700">
                    <span className="font-semibold">OG Title:</span> {page.metadata.og_title}
                  </div>
                )}
                {page.metadata.og_description && (
                  <div className="text-[11px] text-slate-700">
                    <span className="font-semibold">OG Desc:</span> {page.metadata.og_description}
                  </div>
                )}
                {page.metadata.twitter_card && (
                  <div className="text-[11px] text-slate-700">
                    <span className="font-semibold">Twitter Card:</span> {page.metadata.twitter_card}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'headings' && (
          <div className="space-y-1.5">
            {page.headings.length === 0 ? (
              <p className="text-slate-400 italic">No H1–H3 headings found.</p>
            ) : (
              page.headings.map((h, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2 ${
                    h.level === 'h2' ? 'pl-3' : h.level === 'h3' ? 'pl-6' : ''
                  }`}
                >
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px] uppercase flex-shrink-0">
                    {h.level}
                  </span>
                  <span className="text-slate-800">{h.text}</span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'content' && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2 text-[10px] text-slate-500">
              <span>{page.visible_content.paragraphs.length} paragraphs</span>
              <span>•</span>
              <span>{page.visible_content.lists.length} list items</span>
              <span>•</span>
              <span>{page.visible_content.tables.length} tables</span>
              <span>•</span>
              <span>{page.visible_content.image_alts.length} img alts</span>
            </div>
            <div className="p-2 rounded bg-slate-50 border border-slate-200 text-[11px] text-slate-700 whitespace-pre-wrap leading-relaxed">
              {page.visible_content.main_text || 'No visible text extracted.'}
            </div>
          </div>
        )}

        {activeTab === 'links' && (
          <div className="space-y-1">
            <div className="text-[10px] text-slate-500 mb-1">
              {page.internal_links_count} internal • {page.external_links_count} external
            </div>
            {page.discovered_links.length === 0 ? (
              <p className="text-slate-400 italic">No internal links discovered.</p>
            ) : (
              page.discovered_links.map((link, idx) => (
                <div key={idx} className="font-mono text-[11px] text-sky-700 truncate">
                  {link}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'html' && (
          <div className="space-y-1">
            {page.html_truncated && (
              <div className="text-[10px] text-amber-700 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                Rendered HTML truncated to configured byte limit.
              </div>
            )}
            <pre className="p-2 rounded bg-slate-900 text-slate-100 font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all">
              {page.rendered_html.slice(0, 8000)}
              {page.rendered_html.length > 8000 ? '\n... (preview truncated)' : ''}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
