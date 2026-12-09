import { useCallback, useEffect, useState } from 'react';
import {
  deleteGuidelineDocument,
  listGuidelineDocuments,
  uploadGuidelineFile,
} from './guidelinesApi';
import type { GuidelineDocumentRecord, UploadGuidelineResponse } from './types';

export function useGuidelines(activeWorkspaceId: string | null) {
  const [allGuidelines, setAllGuidelines] = useState<GuidelineDocumentRecord[]>([]);
  const [isLoadingGuidelines, setIsLoadingGuidelines] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [guidelinesError, setGuidelinesError] = useState<string | null>(null);

  const refreshGuidelines = useCallback(async () => {
    setIsLoadingGuidelines(true);
    try {
      const res = await listGuidelineDocuments(activeWorkspaceId);
      setAllGuidelines(res.documents || []);
      setGuidelinesError(null);
    } catch (err: unknown) {
      setGuidelinesError(err instanceof Error ? err.message : 'Failed to load guidelines');
    } finally {
      setIsLoadingGuidelines(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    let cancelled = false;
    listGuidelineDocuments(activeWorkspaceId)
      .then((res) => {
        if (!cancelled) {
          setAllGuidelines(res.documents || []);
          setGuidelinesError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setGuidelinesError(err instanceof Error ? err.message : 'Failed to load guidelines');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeWorkspaceId]);

  const workspaceGuidelines = allGuidelines.filter(
    (doc) => doc.workspace_id === activeWorkspaceId
  );

  const uploadGuideline = useCallback(
    async (file: File): Promise<UploadGuidelineResponse> => {
      setIsUploading(true);
      setGuidelinesError(null);
      try {
        const res = await uploadGuidelineFile(file, activeWorkspaceId);
        setAllGuidelines((prev) => {
          const withoutSame = prev.filter((d) => d.document_id !== res.document.document_id);
          return [res.document, ...withoutSame];
        });
        return res;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Upload failed';
        setGuidelinesError(msg);
        throw err;
      } finally {
        setIsUploading(false);
      }
    },
    [activeWorkspaceId]
  );

  const removeGuideline = useCallback(
    async (documentId: string) => {
      await deleteGuidelineDocument(documentId, activeWorkspaceId);
      setAllGuidelines((prev) => prev.filter((d) => d.document_id !== documentId));
    },
    [activeWorkspaceId]
  );

  return {
    allGuidelines,
    workspaceGuidelines,
    isLoadingGuidelines,
    isUploading,
    guidelinesError,
    refreshGuidelines,
    uploadGuideline,
    removeGuideline,
  };
}
