import React, { useEffect, useRef, useState } from 'react';
import type { Workspace } from '../types';
import type {
  GuidelineDocumentRecord,
  UploadGuidelineResponse,
} from '../../guidelines';

interface UploadGuidelinesModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeWorkspace: Workspace | null;
  guidelines: GuidelineDocumentRecord[];
  isUploading: boolean;
  onUploadGuideline: (file: File) => Promise<UploadGuidelineResponse>;
  onRemoveGuideline: (documentId: string) => Promise<void>;
}

const ACCEPTED_EXTENSIONS = ['.pdf', '.txt', '.md', '.json', '.csv', '.docx'];
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const UploadGuidelinesModal: React.FC<UploadGuidelinesModalProps> = ({
  isOpen,
  onClose,
  activeWorkspace,
  guidelines,
  isUploading,
  onUploadGuideline,
  onRemoveGuideline,
}) => {
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const statusBadgeClass = (status: GuidelineDocumentRecord['status']): string => {
    switch (status) {
      case 'INDEXED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PROCESSING':
      case 'UPLOADED':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'FAILED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'DELETING':
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setStatusNotice(null);
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    for (const file of files) {
      const lower = file.name.toLowerCase();
      const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (!hasValidExt) {
        setErrorMsg(
          `Unsupported file format for "${file.name}". Supported: ${ACCEPTED_EXTENSIONS.join(', ')}.`
        );
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setErrorMsg(`"${file.name}" exceeds the 10 MB limit.`);
        continue;
      }

      try {
        const res = await onUploadGuideline(file);
        if (res.duplicate) {
          setStatusNotice(
            `Duplicate detected: "${res.document.original_filename}" is already indexed (ID: ${res.document.document_id.slice(0, 8)}…).`
          );
        } else {
          setStatusNotice(
            `Indexed "${res.document.original_filename}" (${res.document.chunk_count} chunks). Type / in chat to activate it.`
          );
        }
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : `Failed to upload "${file.name}".`
        );
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (docId: string) => {
    setErrorMsg(null);
    setStatusNotice(null);
    setDeletingId(docId);
    try {
      await onRemoveGuideline(docId);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to delete guideline.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/30 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-guidelines-title"
        className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-2">
          <h2 id="upload-guidelines-title" className="type-section-heading text-slate-900">
            Upload Guidelines
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <p className="type-description text-slate-600 mb-3">
          Target context:{' '}
          <strong className="font-semibold text-slate-800">
            {activeWorkspace ? `Workspace: ${activeWorkspace.name}` : 'General / Default context'}
          </strong>
        </p>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_EXTENSIONS.join(',')}
          onChange={handleFileChange}
          className="hidden"
          aria-label="Select guideline files"
        />

        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="w-full border border-dashed border-slate-300 hover:border-[#000080] disabled:opacity-60 rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 bg-slate-50/70 hover:bg-slate-50 transition cursor-pointer"
        >
          <span className="material-symbols-outlined text-[24px] text-[#000080]">
            {isUploading ? 'sync' : 'upload_file'}
          </span>
          <span className="type-card-label text-slate-800">
            {isUploading ? 'Uploading & indexing guideline...' : 'Select guideline documents'}
          </span>
          <span className="type-description text-slate-500">
            Supported formats: {ACCEPTED_EXTENSIONS.join(', ')} (max 10 MB)
          </span>
        </button>

        {statusNotice && (
          <div className="mt-3 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 type-description text-emerald-800">
            {statusNotice}
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 type-description text-rose-700">
            {errorMsg}
          </div>
        )}

        <div className="mt-4">
          <div className="type-description font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Guideline Library ({guidelines.length})
          </div>
          {guidelines.length === 0 ? (
            <p className="type-description text-slate-400 py-2">
              No guideline documents uploaded for this context.
            </p>
          ) : (
            <ul className="space-y-1.5 max-h-52 overflow-y-auto">
              {guidelines.map((doc) => (
                <li
                  key={doc.document_id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="material-symbols-outlined text-[16px] text-slate-500 flex-shrink-0">
                      description
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="type-card-label text-slate-800 truncate">
                          {doc.original_filename}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-medium ${statusBadgeClass(
                            doc.status
                          )}`}
                        >
                          {doc.status}
                        </span>
                      </div>
                      <div className="type-description text-slate-400">
                        {formatBytes(doc.file_size)}
                        {doc.status === 'INDEXED' ? ` • ${doc.chunk_count} chunks` : ''}
                        {doc.profile_status ? ` • Profile: ${doc.profile_status}` : ''}
                        {doc.error_message ? ` • ${doc.error_message}` : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={deletingId === doc.document_id}
                    onClick={() => handleDelete(doc.document_id)}
                    aria-label={`Remove ${doc.original_filename}`}
                    title={`Remove ${doc.original_filename}`}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 transition cursor-pointer flex-shrink-0"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#000080] hover:bg-[#000066] text-white type-navigation transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
