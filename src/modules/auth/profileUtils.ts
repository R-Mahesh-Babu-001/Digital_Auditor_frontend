import type { AuthUser } from './types';

/**
 * Resolve the user's display name from authenticated profile data,
 * falling back to email or "User" if unavailable.
 */
export function getDisplayName(user: AuthUser | null | undefined): string {
  if (!user) return 'User';
  const fullName = user.full_name?.trim();
  if (fullName) return fullName;
  const email = user.email?.trim();
  if (email) return email;
  return 'User';
}

/**
 * Dynamically generate 1-2 uppercase initials from a user's name or profile.
 */
export function getInitials(nameOrUser: string | AuthUser | null | undefined): string {
  const rawName =
    typeof nameOrUser === 'string'
      ? nameOrUser.trim()
      : getDisplayName(nameOrUser);

  if (!rawName || rawName === 'User') {
    return 'U';
  }

  // Handle email fallback like "mahesh@example.com" -> "M"
  if (rawName.includes('@') && !rawName.includes(' ')) {
    const localPart = rawName.split('@')[0]?.trim();
    return localPart ? localPart[0].toUpperCase() : 'U';
  }

  const parts = rawName.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) {
    return parts[0][0].toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Format an ISO timestamp into a readable date string for profile details.
 */
export function formatMemberSince(createdAt?: string | null): string | null {
  if (!createdAt) return null;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
