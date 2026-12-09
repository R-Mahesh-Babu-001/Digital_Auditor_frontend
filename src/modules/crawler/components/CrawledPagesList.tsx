import React from 'react';
import type { PageSummary } from '../types';

interface CrawledPagesListProps {
  pages: PageSummary[];
  selectedPageId: string | null;
  onSelectPage: (pageId: string) => void;
}

export const CrawledPagesList: React.FC<CrawledPagesListProps> = ({
  pages,
  selectedPageId,
  onSelectPage,
}) => {
  if (pages.length === 0) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="type-description font-semibold text-slate-600 uppercase tracking-wider">
          Crawled Pages ({pages.length})
        </span>
      </div>

      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
        {pages.map((page) => {
          const isSelected = page.page_id === selectedPageId;
          const isSuccess = page.status === 'succeeded';

          return (
            <button
              key={page.page_id}
              type="button"
              onClick={() => onSelectPage(page.page_id)}
              className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer ${
                isSelected
                  ? 'border-sky-500 bg-sky-50/70 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="type-description font-semibold text-slate-900 truncate">
                    {page.page_title || page.final_url}
                  </div>
                  <div className="type-description font-mono text-slate-500 truncate mt-0.5">
                    {page.final_url}
                  </div>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded type-description font-mono font-semibold flex-shrink-0 ${
                    isSuccess
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {page.http_status || (isSuccess ? 'OK' : 'ERR')}
                </span>
              </div>

              <div className="flex items-center gap-3 mt-1.5 type-description font-mono text-slate-500">
                <span>Depth {page.depth}</span>
                <span>•</span>
                <span>{page.headings_count} headings</span>
                <span>•</span>
                <span>{page.internal_links_count} links</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
