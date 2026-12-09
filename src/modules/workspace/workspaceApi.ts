import { apiFetch } from '../auth/authApi';

export interface BackendWorkspace {
  workspace_id: string;
  owner_user_id: string;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BackendConversation {
  conversation_id: string;
  thread_id: string;
  workspace_id: string | null;
  user_id?: string | null;
  title?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BackendMessage {
  message_id: string;
  conversation_id: string;
  seq: number;
  role: 'user' | 'assistant';
  content: string;
  message_type: string;
  guideline_id?: string | null;
  guideline_filename?: string | null;
  audit_run_id?: string | null;
  citations?: unknown[];
  evidence_citations?: unknown[];
  created_at: string;
}

export interface BackendAuditArtifact {
  audit_run_id: string;
  target_url: string;
  audit_status: string;
}

export interface ConversationHistoryResponse {
  conversation_id: string;
  messages: BackendMessage[];
  audits: BackendAuditArtifact[];
  total_messages: number;
  total_audits: number;
}

export async function fetchWorkspaces(): Promise<BackendWorkspace[]> {
  const res = await apiFetch('/api/workspaces');
  if (!res.ok) throw new Error(`Failed to fetch workspaces (${res.status})`);
  const data = await res.json();
  return data.workspaces || [];
}

export async function createWorkspaceApi(
  workspaceId: string,
  name: string,
  description?: string
): Promise<BackendWorkspace> {
  const res = await apiFetch('/api/workspaces', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workspace_id: workspaceId, name, description }),
  });
  if (!res.ok) throw new Error(`Failed to create workspace (${res.status})`);
  const data = await res.json();
  return data.workspace;
}

export async function updateWorkspaceApi(workspaceId: string, name: string): Promise<void> {
  await apiFetch(`/api/workspaces/${encodeURIComponent(workspaceId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
}

export async function deleteWorkspaceApi(workspaceId: string): Promise<void> {
  await apiFetch(`/api/workspaces/${encodeURIComponent(workspaceId)}`, {
    method: 'DELETE',
  });
}

export async function fetchConversations(): Promise<BackendConversation[]> {
  const res = await apiFetch('/api/conversations');
  if (!res.ok) throw new Error(`Failed to fetch conversations (${res.status})`);
  const data = await res.json();
  return data.conversations || [];
}

export async function fetchConversationHistory(
  conversationId: string
): Promise<ConversationHistoryResponse> {
  const res = await apiFetch(`/api/conversations/${encodeURIComponent(conversationId)}/history`);
  if (!res.ok) throw new Error(`Failed to fetch conversation history (${res.status})`);
  return res.json();
}

export async function updateConversationApi(
  conversationId: string,
  patch: { title?: string; workspace_id?: string | null }
): Promise<void> {
  await apiFetch(`/api/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

export async function deleteConversationApi(conversationId: string): Promise<void> {
  await apiFetch(`/api/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
  });
}
