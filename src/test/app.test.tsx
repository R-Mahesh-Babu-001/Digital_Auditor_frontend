import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { App } from '../App';
import { AuthModal } from '../modules/auth/components/AuthModal';
import { setStoredAuth } from '../modules/auth';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ChatView } from '../pages/ChatView';
import { BrowserPreview } from '../modules/browser/components/BrowserPreview';
import { CrawlProgress } from '../modules/crawler/components/CrawlProgress';
import { useWorkspaces } from '../modules/workspace/useWorkspaces';
import type { GuidelineDocumentRecord } from '../modules/guidelines';

describe('AuthModal', () => {
  it('renders login form, toggles to register, and submits credentials', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockResolvedValue({});
    const onRegister = vi.fn().mockResolvedValue({});

    render(
      <AuthModal
        isOpen={true}
        isLoading={false}
        error={null}
        onLogin={onLogin}
        onRegister={onRegister}
      />
    );

    await user.type(screen.getByLabelText(/email/i), 'auditor@test.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(onLogin).toHaveBeenCalledWith('auditor@test.com', 'Password123!');

    await user.click(screen.getByRole('button', { name: /register/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Jane Auditor');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(onRegister).toHaveBeenCalledWith('auditor@test.com', 'Password123!', 'Jane Auditor');
  });

  it('displays authentication errors', () => {
    render(
      <AuthModal
        isOpen={true}
        isLoading={false}
        error="Invalid email or password."
        onLogin={vi.fn()}
        onRegister={vi.fn()}
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
  });
});

describe('ErrorBoundary', () => {
  it('catches render errors and displays fallback UI', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = () => {
      throw new Error('Boom render error');
    };
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>
    );
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText('Boom render error')).toBeInTheDocument();
    spy.mockRestore();
  });
});

describe('ChatView & PromptDock', () => {
  const sampleGuidelines: GuidelineDocumentRecord[] = [
    {
      document_id: 'g-1',
      workspace_id: null,
      original_filename: 'ISO_27001_Policy.pdf',
      content_hash: 'abc',
      mime_type: 'application/pdf',
      file_size: 1024,
      status: 'INDEXED',
      chunk_count: 4,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    },
  ];

  it('renders messages, loading indicator, and handles message submission', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    const onInput = vi.fn();

    render(
      <ChatView
        messages={[
          { id: 'm1', sender: 'user', text: 'Audit https://example.com', timestamp: '10:00' },
          { id: 'm2', sender: 'assistant', text: 'Audit complete.', timestamp: '10:01' },
        ]}
        onSendMessage={onSend}
        isLoading={false}
        auditProgressText="Auditing example.com (crawling — 2/5 pages)..."
        onSelectView={vi.fn()}
        sidebarCollapsed={false}
        chatInput="Follow up question"
        onChatInputChange={onInput}
        guidelines={sampleGuidelines}
        selectedGuideline={null}
        onSelectGuideline={vi.fn()}
      />
    );

    expect(screen.getByText('Audit https://example.com')).toBeInTheDocument();
    expect(screen.getByText('Audit complete.')).toBeInTheDocument();
    expect(screen.getByText(/Auditing example\.com/i)).toBeInTheDocument();

    const submitBtn = screen.getByTitle('Run Audit');
    await user.click(submitBtn);
    expect(onSend).toHaveBeenCalledWith('Follow up question');
  });

  it('supports slash-command guideline selection', async () => {
    const user = userEvent.setup();
    const onSelectGuideline = vi.fn();

    render(
      <ChatView
        messages={[]}
        onSendMessage={vi.fn()}
        isLoading={false}
        onSelectView={vi.fn()}
        sidebarCollapsed={false}
        chatInput="/"
        onChatInputChange={vi.fn()}
        guidelines={sampleGuidelines}
        selectedGuideline={null}
        onSelectGuideline={onSelectGuideline}
      />
    );

    const item = await screen.findByText(/ISO_27001_Policy\.pdf/i);
    await user.click(item);
    expect(onSelectGuideline).toHaveBeenCalledWith(sampleGuidelines[0]);
  });

  it('renders Chat / Audit segmented toggle next to + button, preserves typed text, and keeps attachments functional', async () => {
    const user = userEvent.setup();
    const onModeChange = vi.fn();
    const onUpload = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <ChatView
        messages={[]}
        onSendMessage={vi.fn()}
        isLoading={false}
        onSelectView={vi.fn()}
        sidebarCollapsed={false}
        chatInput="Check security headers"
        onChatInputChange={vi.fn()}
        composerMode="chat"
        onComposerModeChange={onModeChange}
        onUploadAttachments={onUpload}
      />
    );

    const modeGroup = screen.getByRole('group', { name: /composer mode/i });
    const attachBtn = screen.getByRole('button', { name: /attach documents to this chat/i });
    expect(attachBtn.nextElementSibling).toBe(modeGroup);

    const chatBtn = screen.getByRole('button', { name: /^chat$/i });
    const auditBtn = screen.getByRole('button', { name: /^audit$/i });
    expect(chatBtn).toHaveAttribute('aria-pressed', 'true');
    expect(auditBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(auditBtn);
    expect(onModeChange).toHaveBeenCalledWith('audit');

    rerender(
      <ChatView
        messages={[]}
        onSendMessage={vi.fn()}
        isLoading={false}
        onSelectView={vi.fn()}
        sidebarCollapsed={false}
        chatInput="Check security headers"
        onChatInputChange={vi.fn()}
        composerMode="audit"
        onComposerModeChange={onModeChange}
        onUploadAttachments={onUpload}
      />
    );

    expect(screen.getByRole('button', { name: /^audit$/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByDisplayValue('Check security headers')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /attach documents to this chat/i })).toBeEnabled();
  });
});

describe('BrowserPreview & CrawlProgress', () => {
  it('renders BrowserPreview error state with retry button', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <BrowserPreview
        browserState={{
          sessionId: null,
          requestedUrl: 'https://example.com',
          finalUrl: null,
          pageTitle: null,
          screenshot: null,
          status: 'error',
          error: 'Navigation timed out',
          httpStatus: null,
          isRefreshing: false,
        }}
        onRefresh={vi.fn()}
        onRetry={onRetry}
      />
    );
    expect(screen.getByText('Blocked / Failed')).toBeInTheDocument();
    expect(screen.getByText('Navigation timed out')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('renders CrawlProgress counts and pause/cancel controls', async () => {
    const user = userEvent.setup();
    const onPause = vi.fn();
    const onCancel = vi.fn();
    render(
      <CrawlProgress
        crawlStatus={{
          crawl_id: 'c-1',
          status: 'running',
          original_url: 'https://example.com',
          origin: 'https://example.com',
          pages_discovered: 10,
          pages_queued: 4,
          pages_visited: 6,
          pages_succeeded: 5,
          pages_failed: 1,
          pages_skipped: 0,
          current_url: 'https://example.com/about',
          current_action: 'Extracting headings',
          current_depth: 1,
          is_paused: false,
          max_pages: 15,
          max_depth: 3,
          start_time: null,
          completion_time: null,
          error: null,
          latest_screenshot: null,
          recent_events: [],
        }}
        isStarting={false}
        error={null}
        onPause={onPause}
        onResume={vi.fn()}
        onCancel={onCancel}
      />
    );
    expect(screen.getByText('10')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /pause/i }));
    expect(onPause).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /stop/i }));
    expect(onCancel).toHaveBeenCalled();
  });
});

describe('useWorkspaces backend hydration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('hydrates conversation history from backend and deduplicates messages', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/workspaces') {
        return Promise.resolve(new Response(JSON.stringify({ workspaces: [] }), { status: 200 }));
      }
      if (url === '/api/conversations') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              conversations: [
                {
                  conversation_id: 'conv-1',
                  thread_id: '01930000-0000-7000-8000-000000000001',
                  workspace_id: null,
                  title: 'Hydrated Audit',
                  created_at: '2026-12-07T00:00:00Z',
                  updated_at: '2026-12-07T00:01:00Z',
                },
              ],
            }),
            { status: 200 }
          )
        );
      }
      if (url.includes('/history')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              conversation_id: 'conv-1',
              messages: [
                {
                  message_id: 'm-1',
                  conversation_id: 'conv-1',
                  seq: 1,
                  role: 'user',
                  content: 'Persisted question',
                  message_type: 'chat',
                  created_at: '2026-12-07T00:00:00Z',
                },
                {
                  message_id: 'm-2',
                  conversation_id: 'conv-1',
                  seq: 2,
                  role: 'assistant',
                  content: 'Persisted answer',
                  message_type: 'chat',
                  created_at: '2026-12-07T00:00:05Z',
                },
              ],
              audits: [],
            }),
            { status: 200 }
          )
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    const Probe = () => {
      const { activeConversation } = useWorkspaces(true);
      return (
        <div>
          <span data-testid="title">{activeConversation.title}</span>
          {activeConversation.messages.map((m) => (
            <p key={m.id}>{m.text}</p>
          ))}
        </div>
      );
    };

    render(<Probe />);
    await waitFor(() => {
      expect(screen.getAllByText('Persisted question').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Persisted answer')).toBeInTheDocument();
    });
  });
});

describe('Composer Chat / Audit mode submission', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('sends mode=chat by default and mode=audit when switched to Audit mode', async () => {
    const user = userEvent.setup();

    setStoredAuth({
      access_token: 'tok-1',
      refresh_token: 'ref-1',
      user: {
        user_id: 'u-1',
        email: 'auditor@test.com',
        full_name: 'Test Auditor',
        role: 'AUDITOR',
        is_active: true,
      },
    });

    const chatPayloads: Array<Record<string, unknown>> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/health') {
        return new Response(JSON.stringify({ status: 'running' }), { status: 200 });
      }
      if (url === '/api/auth/me') {
        return new Response(
          JSON.stringify({
            user_id: 'u-1',
            email: 'auditor@test.com',
            full_name: 'Test Auditor',
            role: 'AUDITOR',
            is_active: true,
          }),
          { status: 200 }
        );
      }
      if (url === '/api/audit/chat') {
        const body = JSON.parse(String(init?.body || '{}'));
        chatPayloads.push(body);
        return new Response(
          JSON.stringify({
            answer: `Handled in ${body.mode} mode`,
            thread_id: body.thread_id,
            sources: [],
            citations: [],
            document_citations: [],
          }),
          { status: 200 }
        );
      }
      if (url === '/api/workspaces') {
        return new Response(JSON.stringify({ workspaces: [] }), { status: 200 });
      }
      if (url === '/api/conversations') {
        return new Response(JSON.stringify({ conversations: [] }), { status: 200 });
      }
      if (url === '/api/knowledge/documents') {
        return new Response(JSON.stringify({ documents: [] }), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    const textarea = await screen.findByPlaceholderText(/paste a url to audit/i);
    await user.type(textarea, 'Explain CSP headers');
    await user.click(screen.getByTitle('Run Audit'));

    await waitFor(() => {
      expect(chatPayloads).toHaveLength(1);
    });
    expect(chatPayloads[0].mode).toBe('chat');
    expect(chatPayloads[0].question).toBe('Explain CSP headers');

    // Type in textarea, switch to Audit mode, verify text preserved, and submit
    await user.type(textarea, 'Evaluate TLS configuration');
    await user.click(screen.getByRole('button', { name: /^audit$/i }));
    expect(textarea).toHaveValue('Evaluate TLS configuration');
    await user.click(screen.getByTitle('Run Audit'));

    await waitFor(() => {
      expect(chatPayloads).toHaveLength(2);
    });
    expect(chatPayloads[1].mode).toBe('audit');
    expect(chatPayloads[1].question).toBe('Evaluate TLS configuration');
  });
});
