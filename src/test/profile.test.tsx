import '@testing-library/jest-dom/vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { Header } from '../components/layout/Header';
import { Sidebar } from '../components/layout/Sidebar';
import { UserAvatar } from '../components/layout/UserAvatar';
import {
  AUTH_EXPIRED_EVENT,
  getDisplayName,
  getInitials,
  setStoredAuth,
  type AuthUser,
} from '../modules/auth';

describe('Profile utilities & UserAvatar', () => {
  it('generates initials dynamically and falls back sensibly', () => {
    expect(getInitials('Mahesh Babu')).toBe('MB');
    expect(getInitials('Mahesh')).toBe('M');
    expect(getInitials('Jane Doe Smith')).toBe('JS');
    expect(getInitials('')).toBe('U');
    expect(getDisplayName(null)).toBe('User');
  });

  it('renders profile image when avatar_url is provided and initials otherwise', () => {
    const userWithAvatar: AuthUser = {
      user_id: 'u-1',
      email: 'priya@example.com',
      full_name: 'Priya Sharma',
      role: 'AUDITOR',
      is_active: true,
      avatar_url: 'https://example.com/avatar.png',
    };
    const { rerender } = render(<UserAvatar user={userWithAvatar} />);
    const img = screen.getByRole('img', { hidden: true });
    expect(img).toHaveAttribute('src', 'https://example.com/avatar.png');
    expect(img).toHaveAttribute('alt', 'Priya Sharma');

    rerender(<UserAvatar user={{ ...userWithAvatar, avatar_url: null }} />);
    expect(screen.queryByRole('img', { hidden: true })).not.toBeInTheDocument();
    expect(screen.getByText('PS')).toBeInTheDocument();
  });
});

describe('Header view toggle & Sidebar profile states', () => {
  const baseSidebarProps = {
    isCollapsed: false,
    onToggleCollapse: vi.fn(),
    workspaces: [],
    conversations: [],
    historyConversations: [],
    activeConversationId: '',
    activeWorkspaceId: null,
    onOpenCreateWorkspace: vi.fn(),
    onOpenUploadGuidelines: vi.fn(),
    onToggleWorkspaceExpand: vi.fn(),
    onSelectConversation: vi.fn(),
    onNewChatInWorkspace: vi.fn(),
    onRequestRenameWorkspace: vi.fn(),
    onRequestDeleteWorkspace: vi.fn(),
    onRequestRenameConversation: vi.fn(),
    onMoveConversation: vi.fn(),
    onRequestDeleteConversation: vi.fn(),
  };

  it('renders Chat Only before Split View in Header and has no user profile in Header', () => {
    const onSelectView = vi.fn();
    render(
      <Header
        currentView="chat"
        onSelectView={onSelectView}
        backendOnline={true}
        targetUrl={null}
      />
    );

    const viewGroup = screen.getByRole('group', { name: /workspace view mode/i });
    const buttons = within(viewGroup).getAllByRole('button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toHaveTextContent('Chat Only');
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
    expect(buttons[1]).toHaveTextContent('Split View');
    expect(buttons[1]).toHaveAttribute('aria-pressed', 'false');

    expect(screen.queryByRole('button', { name: /account menu/i })).not.toBeInTheDocument();
  });

  it('renders Sidebar loading skeleton without showing dummy users', () => {
    render(
      <>
        <Header
          currentView="chat"
          onSelectView={vi.fn()}
          backendOnline={true}
          targetUrl={null}
        />
        <Sidebar {...baseSidebarProps} user={null} isProfileLoading={true} />
      </>
    );

    expect(screen.queryByTestId('header-profile-skeleton')).not.toBeInTheDocument();
    expect(screen.getByTestId('sidebar-profile-skeleton')).toBeInTheDocument();
    expect(screen.queryByText(/Alex Vance/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Site Auditor/i)).not.toBeInTheDocument();
  });

  it('renders Sidebar generic fallback on profile request failure without dummy data', () => {
    render(
      <Sidebar
        {...baseSidebarProps}
        user={null}
        profileError="Failed to load user profile (500)"
        onRetryProfile={vi.fn()}
        onLogout={vi.fn()}
      />
    );

    expect(screen.getByText('User')).toBeInTheDocument();
    expect(screen.getByText('Profile unavailable')).toBeInTheDocument();
    expect(screen.queryByText(/Alex Vance/i)).not.toBeInTheDocument();
  });
});

describe('End-to-end App profile synchronization & view mode switching', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('keeps profile in Sidebar only, swaps Chat Only / Split View without losing state, and supports account switching', async () => {
    const user = userEvent.setup();

    const userA: AuthUser = {
      user_id: 'user-a',
      email: 'priya@audit.com',
      full_name: 'Priya Sharma',
      role: 'REVIEWER',
      is_active: true,
      created_at: '2026-12-01T10:00:00Z',
    };
    const userB: AuthUser = {
      user_id: 'user-b',
      email: 'rohan@audit.com',
      full_name: 'Rohan Mehta',
      role: 'ADMIN',
      is_active: true,
      created_at: '2026-12-05T10:00:00Z',
    };

    let currentLoginUser = userA;

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/health') {
        return Promise.resolve(new Response(JSON.stringify({ status: 'running' }), { status: 200 }));
      }
      if (url === '/api/auth/login') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              access_token: `tok-${currentLoginUser.user_id}`,
              refresh_token: `ref-${currentLoginUser.user_id}`,
              token_type: 'bearer',
              expires_in: 3600,
              user: currentLoginUser,
            }),
            { status: 200 }
          )
        );
      }
      if (url === '/api/auth/logout') {
        return Promise.resolve(
          new Response(JSON.stringify({ logged_out: true, message: 'ok' }), { status: 200 })
        );
      }
      if (url === '/api/workspaces') {
        return Promise.resolve(new Response(JSON.stringify({ workspaces: [] }), { status: 200 }));
      }
      if (url === '/api/conversations') {
        return Promise.resolve(new Response(JSON.stringify({ conversations: [] }), { status: 200 }));
      }
      if (url === '/api/knowledge/documents') {
        return Promise.resolve(new Response(JSON.stringify({ documents: [] }), { status: 200 }));
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    // Unauthenticated: AuthModal is open and no Alex Vance exists
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByText(/Alex Vance/i)).not.toBeInTheDocument();

    // Login as User A
    await user.type(screen.getByLabelText(/email/i), userA.email);
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    // Verify User A appears in Sidebar only (not Header), with dynamic initials PS and role REVIEWER
    await waitFor(() => {
      expect(screen.getByText('Priya Sharma')).toBeInTheDocument();
    });
    const header = screen.getByRole('banner');
    expect(within(header).queryByText('Priya Sharma')).not.toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: /account menu/i })).not.toBeInTheDocument();

    const sidebar = screen.getByRole('complementary', { name: /global sidebar navigation/i });
    expect(within(sidebar).getByText('Priya Sharma')).toBeInTheDocument();
    expect(within(sidebar).getByText('REVIEWER')).toBeInTheDocument();
    expect(within(sidebar).getByText('PS')).toBeInTheDocument();
    expect(screen.queryByText(/Alex Vance/i)).not.toBeInTheDocument();

    // Verify Chat Only and Split View toggle order and layout switching
    const viewGroup = within(header).getByRole('group', { name: /workspace view mode/i });
    const [chatOnlyBtn, splitViewBtn] = within(viewGroup).getAllByRole('button');
    expect(chatOnlyBtn).toHaveTextContent('Chat Only');
    expect(splitViewBtn).toHaveTextContent('Split View');

    // Switch to Split View -> Live Browser & Crawl panel appears
    await user.click(splitViewBtn);
    expect(screen.getByText('Live Browser & Crawl')).toBeInTheDocument();
    expect(splitViewBtn).toHaveAttribute('aria-pressed', 'true');
    expect(chatOnlyBtn).toHaveAttribute('aria-pressed', 'false');

    // Switch back to Chat Only -> full-width chat without browser preview panel
    await user.click(chatOnlyBtn);
    expect(screen.queryByText('Live Browser & Crawl')).not.toBeInTheDocument();
    expect(chatOnlyBtn).toHaveAttribute('aria-pressed', 'true');

    // Open Sidebar profile dropdown -> View Profile
    const sidebarTrigger = within(sidebar).getByRole('button', {
      name: /account menu for priya sharma/i,
    });
    await user.click(sidebarTrigger);
    const menu = screen.getByRole('menu', { name: /user profile menu/i });
    expect(within(menu).getByText('priya@audit.com')).toBeInTheDocument();
    await user.click(within(menu).getByRole('menuitem', { name: /view profile/i }));

    // Verify ProfileModal displays User A details
    const profileDialog = screen.getByRole('dialog', { name: /user profile/i });
    expect(within(profileDialog).getByText('user-a')).toBeInTheDocument();
    expect(within(profileDialog).getAllByText('priya@audit.com').length).toBeGreaterThanOrEqual(1);

    // Sign out from ProfileModal
    await user.click(within(profileDialog).getByRole('button', { name: /sign out/i }));

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
    expect(screen.queryByText('Priya Sharma')).not.toBeInTheDocument();

    // Login as User B
    currentLoginUser = userB;
    await user.type(screen.getByLabelText(/email/i), userB.email);
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(within(sidebar).getByText('Rohan Mehta')).toBeInTheDocument();
    });
    expect(within(sidebar).getByText('ADMIN')).toBeInTheDocument();
    expect(within(sidebar).getByText('RM')).toBeInTheDocument();
    expect(within(header).queryByText('Rohan Mehta')).not.toBeInTheDocument();
    expect(screen.queryByText('Priya Sharma')).not.toBeInTheDocument();
  });

  it('persists profile on refresh via /api/auth/me and clears profile on expired token event', async () => {
    const hydratedUser: AuthUser = {
      user_id: 'user-c',
      email: 'anita@audit.com',
      full_name: 'Anita Nair',
      role: 'AUDITOR',
      is_active: true,
    };

    setStoredAuth({
      access_token: 'valid-token',
      refresh_token: 'valid-refresh',
      user: { ...hydratedUser, full_name: 'Cached Name' },
    });

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/health') {
        return Promise.resolve(new Response(JSON.stringify({ status: 'running' }), { status: 200 }));
      }
      if (url === '/api/auth/me') {
        return Promise.resolve(new Response(JSON.stringify(hydratedUser), { status: 200 }));
      }
      if (url === '/api/workspaces') {
        return Promise.resolve(new Response(JSON.stringify({ workspaces: [] }), { status: 200 }));
      }
      if (url === '/api/conversations') {
        return Promise.resolve(new Response(JSON.stringify({ conversations: [] }), { status: 200 }));
      }
      if (url === '/api/knowledge/documents') {
        return Promise.resolve(new Response(JSON.stringify({ documents: [] }), { status: 200 }));
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    const sidebar = screen.getByRole('complementary', { name: /global sidebar navigation/i });
    await waitFor(() => {
      expect(within(sidebar).getByText('Anita Nair')).toBeInTheDocument();
    });
    expect(within(sidebar).getByText('AN')).toBeInTheDocument();

    // Simulate expired token event
    act(() => {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/session has expired/i);
    });
    expect(screen.queryByText('Anita Nair')).not.toBeInTheDocument();
  });
});
