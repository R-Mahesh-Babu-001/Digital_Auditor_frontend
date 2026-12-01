export interface BrowserOpenRequest {
  url: string;
}

export interface BrowserOpenResponse {
  session_id: string;
  requested_url: string;
  final_url: string;
  page_title: string;
  status: string;
  screenshot: string;
  http_status?: number;
  error?: string | null;
}

export interface BrowserScreenshotResponse {
  session_id: string;
  current_url: string;
  page_title: string;
  status: string;
  screenshot: string;
  captured_at: string;
}

export interface BrowserCloseResponse {
  session_id: string;
  status: string;
  message: string;
}

export interface BrowserSessionStatus {
  session_id: string;
  current_url: string;
  page_title: string;
  status: string;
  created_at: string;
  last_active_at: string;
}

export interface BrowserState {
  sessionId: string | null;
  requestedUrl: string | null;
  finalUrl: string | null;
  pageTitle: string | null;
  screenshot: string | null;
  status: 'idle' | 'loading' | 'loaded' | 'error';
  error: string | null;
  httpStatus: number | null;
  isRefreshing: boolean;
}
