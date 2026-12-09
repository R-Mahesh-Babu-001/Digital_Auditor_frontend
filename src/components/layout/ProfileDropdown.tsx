import React, { useEffect, useRef } from 'react';
import { getDisplayName, type AuthUser } from '../../modules/auth';
import { UserAvatar } from './UserAvatar';

interface ProfileDropdownProps {
  user: AuthUser | null;
  isOpen: boolean;
  onClose: () => void;
  onViewProfile: () => void;
  onLogout: () => void;
  placement?: 'bottom-end' | 'top-start';
  profileError?: string | null;
  onRetryProfile?: () => void;
}

export const ProfileDropdown: React.FC<ProfileDropdownProps> = ({
  user,
  isOpen,
  onClose,
  onViewProfile,
  onLogout,
  placement = 'bottom-end',
  profileError,
  onRetryProfile,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const firstItem = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
    firstItem?.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  const displayName = getDisplayName(user);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = currentIndex >= 0 ? (currentIndex + 1) % items.length : 0;
      items[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
      items[prev]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const positionClass =
    placement === 'top-start'
      ? 'left-0 bottom-full mb-2'
      : 'right-0 top-full mt-2';

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="User profile menu"
      onKeyDown={handleKeyDown}
      className={`absolute ${positionClass} w-64 bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 z-50 transition-all duration-150`}
    >
      {/* Profile Identity Summary */}
      <div className="px-3.5 py-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <UserAvatar user={user} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {displayName}
            </p>
            {user?.email && (
              <p className="text-xs text-slate-500 truncate" title={user.email}>
                {user.email}
              </p>
            )}
            {user?.role && (
              <span className="inline-flex items-center mt-1 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold tracking-wide text-slate-700 border border-slate-200/80">
                {user.role}
              </span>
            )}
          </div>
        </div>

        {profileError && (
          <div className="mt-2 flex items-center justify-between gap-2 px-2 py-1 rounded-md bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
            <span className="truncate">Profile sync failed</span>
            {onRetryProfile && (
              <button
                type="button"
                onClick={onRetryProfile}
                className="font-semibold text-amber-900 hover:underline flex-shrink-0 cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        )}
      </div>

      {/* Menu Actions */}
      <div className="py-1">
        {user && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onViewProfile();
            }}
            className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:bg-slate-50 focus:outline-none flex items-center gap-2.5 transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-slate-500">
              person
            </span>
            <span>View Profile</span>
          </button>
        )}
      </div>

      <div className="border-t border-slate-100 pt-1">
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className="w-full px-3.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 focus:bg-rose-50 focus:outline-none flex items-center gap-2.5 transition cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">logout</span>
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
};
