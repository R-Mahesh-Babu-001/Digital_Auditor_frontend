import React, { useState } from 'react';
import { getDisplayName, getInitials, type AuthUser } from '../../modules/auth';

interface UserAvatarProps {
  user?: AuthUser | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-7 h-7 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-12 h-12 text-base',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  user,
  size = 'sm',
  className = '',
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const displayName = getDisplayName(user);
  const initials = getInitials(user);
  const avatarUrl = user?.avatar_url?.trim() || null;
  const showImage = Boolean(avatarUrl && failedUrl !== avatarUrl);

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-full flex-shrink-0 flex items-center justify-center overflow-hidden select-none border border-sky-200 bg-sky-50 text-[#000080] font-semibold ${className}`}
      aria-hidden="true"
    >
      {showImage && avatarUrl ? (
        <img
          src={avatarUrl}
          alt={displayName}
          onError={() => setFailedUrl(avatarUrl)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};
