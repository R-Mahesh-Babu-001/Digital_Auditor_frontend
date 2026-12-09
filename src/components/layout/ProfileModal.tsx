import React, { useEffect } from 'react';
import { formatMemberSince, getDisplayName, type AuthUser } from '../../modules/auth';
import { UserAvatar } from './UserAvatar';

interface ProfileModalProps {
  isOpen: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onLogout: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  user,
  onClose,
  onLogout,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !user) return null;

  const displayName = getDisplayName(user);
  const memberSince = formatMemberSince(user.created_at);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 id="profile-modal-title" className="text-base font-semibold text-slate-900">
            User Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center gap-4">
            <UserAvatar user={user} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-slate-900 truncate">{displayName}</p>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-sky-50 text-[#000080] border border-sky-200 text-[11px] font-semibold">
                  {user.role}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${
                    user.is_active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      user.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  {user.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50/50 text-xs">
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 font-medium">Full Name</dt>
              <dd className="text-slate-900 font-medium truncate">{displayName}</dd>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 font-medium">Email</dt>
              <dd className="text-slate-900 truncate">{user.email}</dd>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 font-medium">Role</dt>
              <dd className="text-slate-900 font-semibold">{user.role}</dd>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 font-medium">User ID</dt>
              <dd className="font-mono text-slate-700 truncate max-w-[200px]" title={user.user_id}>
                {user.user_id}
              </dd>
            </div>
            {memberSince && (
              <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Member Since</dt>
                <dd className="text-slate-900">{memberSince}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 transition cursor-pointer"
          >
            Sign Out
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
