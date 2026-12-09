export type AttachmentStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'INDEXED'
  | 'FAILED'
  | 'DELETING';

export interface ChatAttachmentRecord {
  attachment_id: string;
  conversation_id: string;
  thread_id: string;
  workspace_id: string | null;
  document_type: 'chat_attachment';
  original_filename: string;
  file_type: string;
  mime_type: string;
  file_size: number;
  content_hash: string;
  status: AttachmentStatus;
  chunk_count: number;
  embedding_model?: string | null;
  embedding_dimensions?: number | null;
  created_at: string;
  updated_at: string;
  error_message?: string | null;
}

export interface UploadAttachmentResult {
  attachment: ChatAttachmentRecord;
  duplicate: boolean;
  message: string;
}

export interface UploadAttachmentsResponse {
  results: UploadAttachmentResult[];
  uploaded_count: number;
}

export interface AttachmentListResponse {
  attachments: ChatAttachmentRecord[];
  total: number;
}

export interface DocumentCitationReference {
  citation_id: string;
  attachment_id: string;
  original_filename: string;
  section?: string | null;
  location: string;
  chunk_id: string;
  excerpt: string;
}
