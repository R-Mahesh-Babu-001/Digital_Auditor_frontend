import { apiFetch } from '../auth/authApi';
import type {
  AttachmentListResponse,
  UploadAttachmentsResponse,
} from './types';

async function parseError(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (data?.detail) return String(data.detail);
  } catch {
    // Fallback
  }
  return fallback;
}

export async function uploadChatAttachments(
  files: File[],
  conversationId: string,
  threadId: string,
  workspaceId: string | null
): Promise<UploadAttachmentsResponse> {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  formData.append('conversation_id', conversationId);
  formData.append('thread_id', threadId);
  if (workspaceId) {
    formData.append('workspace_id', workspaceId);
  }

  const response = await apiFetch('/api/attachments/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(
      await parseError(response, `Attachment upload failed (HTTP ${response.status})`)
    );
  }
  return response.json();
}

export async function listChatAttachments(
  conversationId: string,
  workspaceId: string | null
): Promise<AttachmentListResponse> {
  const params = new URLSearchParams({ conversation_id: conversationId });
  if (workspaceId) {
    params.set('workspace_id', workspaceId);
  }
  const response = await apiFetch(`/api/attachments?${params.toString()}`);
  if (!response.ok) {
    throw new Error(
      await parseError(response, `Failed to load attachments (HTTP ${response.status})`)
    );
  }
  return response.json();
}

export async function deleteChatAttachment(
  attachmentId: string,
  conversationId: string,
  workspaceId: string | null
): Promise<void> {
  const params = new URLSearchParams({ conversation_id: conversationId });
  if (workspaceId) {
    params.set('workspace_id', workspaceId);
  }
  const response = await apiFetch(
    `/api/attachments/${encodeURIComponent(attachmentId)}?${params.toString()}`,
    { method: 'DELETE' }
  );
  if (!response.ok) {
    throw new Error(
      await parseError(response, `Failed to remove attachment (HTTP ${response.status})`)
    );
  }
}
