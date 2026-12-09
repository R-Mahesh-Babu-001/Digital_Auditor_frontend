import { useCallback, useEffect, useState } from 'react';
import {
  deleteChatAttachment,
  listChatAttachments,
  uploadChatAttachments,
} from './attachmentsApi';
import type { ChatAttachmentRecord } from './types';

export function useAttachments(
  conversationId: string,
  threadId: string,
  workspaceId: string | null
) {
  const [attachments, setAttachments] = useState<ChatAttachmentRecord[]>([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listChatAttachments(conversationId, workspaceId)
      .then((res) => {
        if (!cancelled) {
          setAttachments(res.attachments || []);
          setAttachmentError(null);
          setAttachmentNotice(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAttachments([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [conversationId, workspaceId]);

  const uploadAttachments = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setIsUploadingAttachments(true);
      setAttachmentError(null);
      setAttachmentNotice(null);
      try {
        const res = await uploadChatAttachments(
          files,
          conversationId,
          threadId,
          workspaceId
        );
        const added = res.results.map((r) => r.attachment);
        setAttachments((prev) => {
          const addedIds = new Set(added.map((a) => a.attachment_id));
          return [...added, ...prev.filter((p) => !addedIds.has(p.attachment_id))];
        });
        const dupCount = res.results.filter((r) => r.duplicate).length;
        if (dupCount === res.results.length) {
          setAttachmentNotice(res.results[0]?.message || 'Document already attached.');
        } else if (res.results.length === 1) {
          setAttachmentNotice(res.results[0].message);
        } else {
          setAttachmentNotice(`Attached ${res.results.length} documents to this chat.`);
        }
      } catch (err: unknown) {
        setAttachmentError(
          err instanceof Error ? err.message : 'Failed to upload attachment.'
        );
      } finally {
        setIsUploadingAttachments(false);
      }
    },
    [conversationId, threadId, workspaceId]
  );

  const removeAttachment = useCallback(
    async (attachmentId: string) => {
      setAttachmentError(null);
      await deleteChatAttachment(attachmentId, conversationId, workspaceId);
      setAttachments((prev) => prev.filter((a) => a.attachment_id !== attachmentId));
    },
    [conversationId, workspaceId]
  );

  return {
    attachments,
    isUploadingAttachments,
    attachmentNotice,
    attachmentError,
    uploadAttachments,
    removeAttachment,
  };
}
