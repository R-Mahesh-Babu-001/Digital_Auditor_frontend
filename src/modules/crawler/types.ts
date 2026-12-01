export interface CrawlStartRequest {
  url: string;
  max_pages?: number;
  max_depth?: number;
  navigation_timeout_ms?: number;
  max_concurrent_pages?: number;
  respect_robots_txt?: boolean;
}

export interface CrawlStartResponse {
  crawl_id: string;
  status: string;
  requested_url: string;
  max_pages: number;
  max_depth: number;
}

export interface CrawlEvent {
  event_type: string;
  timestamp: string;
  message: string;
  url?: string | null;
  depth?: number | null;
}

export interface CrawlStatusResponse {
  crawl_id: string;
  status: 'running' | 'paused' | 'completed' | 'cancelled' | 'failed';
  original_url: string;
  origin: string;
  pages_discovered: number;
  pages_queued: number;
  pages_visited: number;
  pages_succeeded: number;
  pages_failed: number;
  pages_skipped: number;
  current_url: string | null;
  current_action: string | null;
  current_depth: number;
  is_paused: boolean;
  max_pages: number;
  max_depth: number;
  start_time: string | null;
  completion_time: string | null;
  error: string | null;
  latest_screenshot: string | null;
  recent_events: CrawlEvent[];
}

export interface PageSummary {
  page_id: string;
  requested_url: string;
  final_url: string;
  depth: number;
  status: 'succeeded' | 'failed';
  http_status: number | null;
  page_title: string;
  canonical_url: string | null;
  page_description: string | null;
  headings_count: number;
  internal_links_count: number;
  external_links_count: number;
  extracted_at: string;
  screenshot: string | null;
  error: string | null;
}

export interface CrawlResultsResponse {
  crawl_id: string;
  status: string;
  original_url: string;
  total_pages: number;
  pages_succeeded: number;
  pages_failed: number;
  pages_skipped: number;
  report_note: string;
  pages: PageSummary[];
}

export interface HeadingItem {
  level: string;
  text: string;
}

export interface PageMetadata {
  meta_description: string | null;
  meta_keywords: string | null;
  og_title: string | null;
  og_description: string | null;
  og_url: string | null;
  og_image: string | null;
  twitter_card: string | null;
  twitter_title: string | null;
  twitter_description: string | null;
  twitter_image: string | null;
}

export interface VisibleContent {
  main_text: string;
  paragraphs: string[];
  lists: string[];
  tables: string[];
  image_alts: string[];
  nav_text: string[];
}

export interface PageDetail {
  page_id: string;
  requested_url: string;
  final_url: string;
  depth: number;
  status: string;
  http_status: number | null;
  page_title: string;
  canonical_url: string | null;
  page_description: string | null;
  robots_meta: string | null;
  language: string | null;
  metadata: PageMetadata;
  headings: HeadingItem[];
  visible_content: VisibleContent;
  rendered_html: string;
  html_truncated: boolean;
  text_truncated: boolean;
  discovered_links: string[];
  internal_links_count: number;
  external_links_count: number;
  screenshot: string | null;
  extracted_at: string;
  error: string | null;
}

export interface CrawlCancelResponse {
  crawl_id: string;
  status: string;
  message: string;
}
