import { apiFetch } from '../auth/authApi';
import type {
  GuidelineDocumentRecord,
  GuidelineListResponse,
  UploadGuidelineResponse,
} from './types';

async function parseApiError(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (data?.detail) return String(data.detail);
  } catch {
    // Fallback
  }
  return fallback;
}

export async function uploadGuidelineFile(
  file: File,
  workspaceId: string | null
): Promise<UploadGuidelineResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (workspaceId) {
    formData.append('workspace_id', workspaceId);
  }

  const response = await apiFetch('/api/knowledge/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(
      await parseApiError(response, `Upload failed (HTTP ${response.status})`)
    );
  }
  return response.json();
}

export async function listGuidelineDocuments(
  workspaceId?: string | null
): Promise<GuidelineListResponse> {
  const params = new URLSearchParams();
  if (workspaceId) {
    params.set('workspace_id', workspaceId);
  }
  const qs = params.toString();
  const url = qs ? `/api/knowledge/documents?${qs}` : '/api/knowledge/documents';

  const response = await apiFetch(url);
  if (!response.ok) {
    throw new Error(
      await parseApiError(response, `Failed to load guidelines (HTTP ${response.status})`)
    );
  }
  return response.json();
}

export async function getGuidelineDocument(
  documentId: string,
  workspaceId?: string | null
): Promise<GuidelineDocumentRecord> {
  const params = new URLSearchParams();
  if (workspaceId) {
    params.set('workspace_id', workspaceId);
  }
  const qs = params.toString();
  const url = qs
    ? `/api/knowledge/documents/${encodeURIComponent(documentId)}?${qs}`
    : `/api/knowledge/documents/${encodeURIComponent(documentId)}`;

  const response = await apiFetch(url);
  if (!response.ok) {
    throw new Error(
      await parseApiError(response, `Failed to fetch guideline (HTTP ${response.status})`)
    );
  }
  return response.json();
}

export async function deleteGuidelineDocument(
  documentId: string,
  workspaceId?: string | null
): Promise<void> {
  const params = new URLSearchParams();
  if (workspaceId) {
    params.set('workspace_id', workspaceId);
  }
  const qs = params.toString();
  const url = qs
    ? `/api/knowledge/documents/${encodeURIComponent(documentId)}?${qs}`
    : `/api/knowledge/documents/${encodeURIComponent(documentId)}`;

  const response = await apiFetch(url, { method: 'DELETE' });
  if (!response.ok) {
    throw new Error(
      await parseApiError(response, `Failed to delete guideline (HTTP ${response.status})`)
    );
  }
}
