import type { Message } from '../../components/chat/ChatMessage';

export interface Workspace {
  workspace_id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  expanded?: boolean;
}

export interface Conversation {
  conversation_id: string;
  thread_id: string;
  title: string;
  workspace_id: string | null;
  target_url: string | null;
  created_at: string;
  updated_at: string;
  messages: Message[];
}

export interface GuidelineDocument {
  id: string;
  name: string;
  size_bytes: number;
  mime_type: string;
  workspace_id: string | null;
  uploaded_at: string;
}
