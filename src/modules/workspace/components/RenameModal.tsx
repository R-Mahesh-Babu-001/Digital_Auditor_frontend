import React, { useEffect, useRef, useState } from 'react';

interface RenameModalProps {
  isOpen: boolean;
  title: string;
  initialValue: string;
  label: string;
  onClose: () => void;
  onSave: (nextValue: string) => void;
}

export const RenameModal: React.FC<RenameModalProps> = ({
  isOpen,
  title,
  initialValue,
  label,
  onClose,
  onSave,
}) => {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSave(value.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/30 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-modal-title"
        className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="rename-modal-title" className="type-section-heading text-slate-900 mb-3">
          {title}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="rename-input" className="block type-card-label text-slate-700 mb-1">
              {label}
            </label>
            <input
              id="rename-input"
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              maxLength={100}
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 type-body text-slate-900 focus:outline-none focus:border-[#000080]"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 type-navigation transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!value.trim()}
              className="px-4 py-2 rounded-lg bg-[#000080] hover:bg-[#000066] disabled:bg-slate-300 text-white type-navigation transition cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
