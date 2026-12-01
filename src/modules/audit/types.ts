export interface AuditStartRequest {
  url: string;
  max_pages?: number;
  max_depth?: number;
}

export interface AuditStartResponse {
  audit_id: string;
  crawl_id: string;
  status: string;
  url: string;
}

export interface AuditCoverage {
  discovered_pages: number;
  audited_pages: number;
  failed_pages: number;
  skipped_pages: number;
  unreached_pages: number;
  coverage_percent: number;
}

export interface AuditStatusResponse {
  audit_id: string;
  crawl_id: string;
  url: string;
  status: 'crawling' | 'analyzing' | 'synthesizing' | 'completed' | 'partially_completed' | 'cancelled' | 'failed';
  coverage: AuditCoverage;
  findings_count: number;
  report_markdown: string | null;
  error: string | null;
  created_at: string | null;
  completed_at: string | null;
}
