export type DocumentStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'INDEXED'
  | 'FAILED'
  | 'DELETING';

export interface GuidelineDocumentRecord {
  document_id: string;
  workspace_id: string | null;
  original_filename: string;
  content_hash: string;
  mime_type: string;
  file_size: number;
  status: DocumentStatus;
  embedding_model?: string | null;
  embedding_dimensions?: number | null;
  chunk_count: number;
  profile_status?: string | null;
  created_at: string;
  updated_at: string;
  error_message?: string | null;
}

export interface UploadGuidelineResponse {
  document: GuidelineDocumentRecord;
  duplicate: boolean;
  message: string;
}

export interface GuidelineListResponse {
  documents: GuidelineDocumentRecord[];
  total: number;
}

export interface ChatSourceReference {
  chunk_id: string;
  document_id: string;
  original_filename: string;
  page_number?: number | null;
  section_title?: string | null;
  section_path?: string | null;
  source_location?: string | null;
  chunk_index: number;
  distance?: number | null;
}

export interface CitationReference {
  citation_id: string;
  document_id: string;
  original_filename: string;
  section?: string | null;
  location: string;
  chunk_id: string;
  excerpt: string;
}

export interface EvidenceCitationReference {
  citation_id: string;
  url: string;
  page_title?: string | null;
  finding_id?: string | null;
  category?: string | null;
  evidence_ref: string;
  observed_value: string;
  capture_context: string;
}
