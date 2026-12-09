import { useState, useEffect, useCallback, useRef } from 'react';
import { cancelAuditRun, getAuditRunStatus, startAuditRun } from './auditApi';
import type { AuditStartResponse, AuditStatusResponse } from './types';

interface UseAuditOptions {
  onReportReady?: (result: AuditStatusResponse) => void;
  onAuditFailed?: (errorMsg: string) => void;
}

export function useAudit(options: UseAuditOptions = {}) {
  const [auditId, setAuditId] = useState<string | null>(null);
  const [auditStatus, setAuditStatus] = useState<AuditStatusResponse | null>(null);
  const [isAuditRunning, setIsAuditRunning] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const pollRef = useRef<number | null>(null);
  const deliveredRef = useRef<string | null>(null);
  const onReportReadyRef = useRef(options.onReportReady);
  const onAuditFailedRef = useRef(options.onAuditFailed);

  useEffect(() => {
    onReportReadyRef.current = options.onReportReady;
    onAuditFailedRef.current = options.onAuditFailed;
  }, [options.onReportReady, options.onAuditFailed]);

  const clearPoll = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const pollAudit = useCallback(
    async (id: string) => {
      try {
        const next = await getAuditRunStatus(id);
        setAuditStatus(next);

        const active = next.status === 'crawling' || next.status === 'analyzing' || next.status === 'synthesizing';
        if (!active) {
          clearPoll();
          setIsAuditRunning(false);
          if (deliveredRef.current !== id) {
            deliveredRef.current = id;
            if (next.report_markdown) {
              onReportReadyRef.current?.(next);
            } else if (next.error || next.status === 'failed') {
              onAuditFailedRef.current?.(next.error || 'Audit failed before generating a report.');
            }
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to poll audit status';
        setAuditError(msg);
        setIsAuditRunning(false);
        clearPoll();
      }
    },
    [clearPoll]
  );

  useEffect(() => {
    if (!auditId) return;
    clearPoll();
    const t = window.setTimeout(() => pollAudit(auditId), 0);
    pollRef.current = window.setInterval(() => pollAudit(auditId), 1200);
    return () => {
      window.clearTimeout(t);
      clearPoll();
    };
  }, [auditId, clearPoll, pollAudit]);

  const beginAudit = useCallback(
    async (
      url: string,
      maxPages = 15,
      maxDepth = 3,
      threadId?: string,
      guidelineId?: string | null,
      workspaceId?: string | null,
      conversationId?: string,
      messageId?: string
    ): Promise<AuditStartResponse> => {
      clearPoll();
      deliveredRef.current = null;
      setAuditError(null);
      setAuditStatus(null);
      setIsAuditRunning(true);
      try {
        const res = await startAuditRun({
          url,
          max_pages: maxPages,
          max_depth: maxDepth,
          thread_id: threadId,
          conversation_id: conversationId,
          message_id: messageId,
          guideline_id: guidelineId ?? null,
          workspace_id: workspaceId ?? null,
        });
        setAuditId(res.audit_id);
        return res;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to start audit';
        setAuditError(msg);
        setIsAuditRunning(false);
        throw err;
      }
    },
    [clearPoll]
  );

  const stopAudit = useCallback(async () => {
    if (!auditId) return;
    try {
      await cancelAuditRun(auditId);
      await pollAudit(auditId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to cancel audit';
      setAuditError(msg);
    }
  }, [auditId, pollAudit]);

  const resetAudit = useCallback(() => {
    clearPoll();
    deliveredRef.current = null;
    setAuditId(null);
    setAuditStatus(null);
    setIsAuditRunning(false);
    setAuditError(null);
  }, [clearPoll]);

  return {
    auditId,
    auditStatus,
    isAuditRunning,
    auditError,
    beginAudit,
    stopAudit,
    resetAudit,
  };
}
