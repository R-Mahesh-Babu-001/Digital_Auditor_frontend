import { useState, useEffect, useCallback, useRef } from 'react';
import type { Message } from '../../components/chat/ChatMessage';
import { generateUuidV7, isValidUuid } from '../audit/threadId';
import type { Conversation, GuidelineDocument, Workspace } from './types';
import {
  createWorkspaceApi,
  deleteConversationApi,
  deleteWorkspaceApi,
  fetchConversationHistory,
  fetchConversations,
  fetchWorkspaces,
  updateConversationApi,
  updateWorkspaceApi,
} from './workspaceApi';

const STORAGE_KEY_WORKSPACES = 'digital_audit_workspaces_v1';
const STORAGE_KEY_CONVERSATIONS = 'digital_audit_conversations_v1';
const STORAGE_KEY_ACTIVE_CONV_ID = 'digital_audit_active_conversation_id_v1';
const STORAGE_KEY_ACTIVE_WS_ID = 'digital_audit_active_workspace_id_v1';
const STORAGE_KEY_GUIDELINES = 'digital_audit_guidelines_v1';

// Legacy keys for seamless migration on first load
const LEGACY_KEY_MESSAGES = 'digital_audit_chat_messages';
const LEGACY_KEY_TARGET_URL = 'digital_audit_target_url';
const LEGACY_KEY_THREAD_ID = 'digital_audit_thread_id';

export function deriveConversationTitle(messages: Message[], targetUrl: string | null): string {
  const firstUser = messages.find((m) => m.sender === 'user');
  if (firstUser && firstUser.text.trim()) {
    const raw = firstUser.text.trim().replace(/\s+/g, ' ');
    return raw.length > 42 ? `${raw.slice(0, 42)}…` : raw;
  }
  if (targetUrl) {
    try {
      const host = new URL(targetUrl.startsWith('http') ? targetUrl : `https://${targetUrl}`).hostname;
      return `Website Audit - ${host}`;
    } catch {
      return `Website Audit - ${targetUrl}`;
    }
  }
  return 'New Audit Conversation';
}

function createEmptyConversation(
  workspaceId: string | null = null,
  reuseLegacyThread = false
): Conversation {
  const now = new Date().toISOString();
  let threadId = generateUuidV7();
  if (reuseLegacyThread) {
    try {
      const legacyTid = localStorage.getItem(LEGACY_KEY_THREAD_ID);
      if (isValidUuid(legacyTid) && workspaceId === null) {
        threadId = legacyTid;
      }
    } catch {
      // Ignore
    }
  }
  return {
    conversation_id: generateUuidV7(),
    thread_id: threadId,
    title: 'New Audit Conversation',
    workspace_id: workspaceId,
    target_url: null,
    created_at: now,
    updated_at: now,
    messages: [],
  };
}

export function useWorkspaces(isAuthenticated = true) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_WORKSPACES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    return [];
  });

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CONVERSATIONS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      // Migrate any existing legacy messages into an initial conversation if present
      const legacyMsgsRaw = localStorage.getItem(LEGACY_KEY_MESSAGES);
      const legacyUrl = localStorage.getItem(LEGACY_KEY_TARGET_URL) || null;
      const legacyTid = localStorage.getItem(LEGACY_KEY_THREAD_ID);
      if (legacyMsgsRaw) {
        const legacyMsgs = JSON.parse(legacyMsgsRaw);
        if (Array.isArray(legacyMsgs) && legacyMsgs.length > 0) {
          const now = new Date().toISOString();
          return [
            {
              conversation_id: generateUuidV7(),
              thread_id: isValidUuid(legacyTid) ? legacyTid : generateUuidV7(),
              title: deriveConversationTitle(legacyMsgs, legacyUrl),
              workspace_id: null,
              target_url: legacyUrl,
              created_at: now,
              updated_at: now,
              messages: legacyMsgs,
            },
          ];
        }
      }
    } catch {
      // Fallback
    }
    return [createEmptyConversation(null, true)];
  });

  const [activeConversationId, setActiveConversationId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ACTIVE_CONV_ID);
      if (saved) return saved;
    } catch {
      // Ignore
    }
    return '';
  });

  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_ACTIVE_WS_ID) || null;
    } catch {
      return null;
    }
  });

  const [guidelines, setGuidelines] = useState<GuidelineDocument[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_GUIDELINES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    return [];
  });

  // Ensure activeConversationId always points to a valid conversation
  const activeConversation =
    conversations.find((c) => c.conversation_id === activeConversationId) || conversations[0];

  const hydratedConvIdsRef = useRef<Set<string>>(new Set());

  // Hydrate workspaces & conversations from backend when authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      hydratedConvIdsRef.current.clear();
      setWorkspaces([]);
      setConversations([createEmptyConversation(null, false)]);
      setActiveWorkspaceId(null);
      setActiveConversationId('');
      setGuidelines([]);
      return;
    }
    let cancelled = false;

    Promise.all([fetchWorkspaces().catch(() => null), fetchConversations().catch(() => null)]).then(
      ([wsList, convList]) => {
        if (cancelled) return;
        if (wsList && wsList.length > 0) {
          setWorkspaces((prev) => {
            const byId = new Map(prev.map((w) => [w.workspace_id, w]));
            for (const bw of wsList) {
              const local = byId.get(bw.workspace_id);
              byId.set(bw.workspace_id, {
                workspace_id: bw.workspace_id,
                name: bw.name,
                description: bw.description ?? undefined,
                created_at: bw.created_at,
                updated_at: bw.updated_at,
                expanded: local?.expanded ?? true,
              });
            }
            return Array.from(byId.values());
          });
        }
        if (convList && convList.length > 0) {
          setConversations((prev) => {
            const byId = new Map(prev.map((c) => [c.conversation_id, c]));
            for (const bc of convList) {
              const existing = byId.get(bc.conversation_id);
              byId.set(bc.conversation_id, {
                conversation_id: bc.conversation_id,
                thread_id: bc.thread_id,
                title: bc.title || existing?.title || 'Audit Conversation',
                workspace_id: bc.workspace_id ?? null,
                target_url: existing?.target_url ?? null,
                created_at: bc.created_at,
                updated_at: bc.updated_at,
                messages: existing?.messages ?? [],
              });
            }
            return Array.from(byId.values()).sort((a, b) =>
              b.updated_at.localeCompare(a.updated_at)
            );
          });
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Hydrate active conversation messages from backend SQLite history
  useEffect(() => {
    if (!isAuthenticated || !activeConversation?.conversation_id) return;
    const convId = activeConversation.conversation_id;
    if (hydratedConvIdsRef.current.has(convId)) return;
    let cancelled = false;

    fetchConversationHistory(convId)
      .then((hist) => {
        if (cancelled) return;
        hydratedConvIdsRef.current.add(convId);
        if (!hist.messages || hist.messages.length === 0) return;

        const latestAuditUrl =
          hist.audits && hist.audits.length > 0
            ? hist.audits[hist.audits.length - 1].target_url
            : null;

        const mapped: Message[] = hist.messages.map((m) => ({
          id: m.message_id,
          sender: m.role === 'assistant' ? 'assistant' : 'user',
          text: m.content,
          timestamp: new Date(m.created_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          targetUrl: latestAuditUrl,
          guidelineName: m.guideline_filename ?? null,
          citations: (m.citations as Message['citations']) ?? [],
          evidenceCitations: (m.evidence_citations as Message['evidenceCitations']) ?? [],
        }));

        setConversations((prev) =>
          prev.map((c) => {
            if (c.conversation_id !== convId) return c;
            // Deduplicate by message id while preserving backend seq order
            const seen = new Set(mapped.map((m) => m.id));
            const extraLocal = c.messages.filter((m) => !seen.has(m.id));
            const merged = [...mapped, ...extraLocal];
            return {
              ...c,
              messages: merged,
              target_url: c.target_url || latestAuditUrl,
              title:
                c.title === 'New Audit Conversation'
                  ? deriveConversationTitle(merged, c.target_url || latestAuditUrl)
                  : c.title,
            };
          })
        );
      })
      .catch(() => {
        // Offline / new unsaved conversation fallback
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, activeConversation?.conversation_id]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_WORKSPACES, JSON.stringify(workspaces));
    } catch {
      // Ignore
    }
  }, [workspaces]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CONVERSATIONS, JSON.stringify(conversations));
    } catch {
      // Ignore
    }
  }, [conversations]);

  useEffect(() => {
    try {
      if (activeConversation?.conversation_id) {
        localStorage.setItem(STORAGE_KEY_ACTIVE_CONV_ID, activeConversation.conversation_id);
        localStorage.setItem(LEGACY_KEY_THREAD_ID, activeConversation.thread_id);
        localStorage.setItem(LEGACY_KEY_MESSAGES, JSON.stringify(activeConversation.messages));
        if (activeConversation.target_url) {
          localStorage.setItem(LEGACY_KEY_TARGET_URL, activeConversation.target_url);
        } else {
          localStorage.removeItem(LEGACY_KEY_TARGET_URL);
        }
      }
    } catch {
      // Ignore
    }
  }, [activeConversation]);

  useEffect(() => {
    try {
      if (activeWorkspaceId) {
        localStorage.setItem(STORAGE_KEY_ACTIVE_WS_ID, activeWorkspaceId);
      } else {
        localStorage.removeItem(STORAGE_KEY_ACTIVE_WS_ID);
      }
    } catch {
      // Ignore
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GUIDELINES, JSON.stringify(guidelines));
    } catch {
      // Ignore
    }
  }, [guidelines]);

  const createWorkspace = useCallback((name: string, description?: string): Workspace => {
    const now = new Date().toISOString();
    const ws: Workspace = {
      workspace_id: generateUuidV7(),
      name: name.trim(),
      description: description?.trim() || undefined,
      created_at: now,
      updated_at: now,
      expanded: true,
    };
    setWorkspaces((prev) => [ws, ...prev]);
    setActiveWorkspaceId(ws.workspace_id);
    if (isAuthenticated) {
      createWorkspaceApi(ws.workspace_id, ws.name, ws.description).catch(() => {});
    }
    return ws;
  }, [isAuthenticated]);

  const renameWorkspace = useCallback((workspaceId: string, nextName: string) => {
    const trimmed = nextName.trim();
    if (!trimmed) return;
    setWorkspaces((prev) =>
      prev.map((w) =>
        w.workspace_id === workspaceId
          ? { ...w, name: trimmed, updated_at: new Date().toISOString() }
          : w
      )
    );
    if (isAuthenticated) {
      updateWorkspaceApi(workspaceId, trimmed).catch(() => {});
    }
  }, [isAuthenticated]);

  const toggleWorkspaceExpanded = useCallback((workspaceId: string) => {
    setWorkspaces((prev) =>
      prev.map((w) =>
        w.workspace_id === workspaceId ? { ...w, expanded: w.expanded === false } : w
      )
    );
  }, []);

  const deleteWorkspace = useCallback(
    (workspaceId: string) => {
      // Move conversations back into History instead of deleting them
      setConversations((prev) =>
        prev.map((c) =>
          c.workspace_id === workspaceId
            ? { ...c, workspace_id: null, updated_at: new Date().toISOString() }
            : c
        )
      );
      setWorkspaces((prev) => prev.filter((w) => w.workspace_id !== workspaceId));
      if (activeWorkspaceId === workspaceId) {
        setActiveWorkspaceId(null);
      }
      if (isAuthenticated) {
        deleteWorkspaceApi(workspaceId).catch(() => {});
      }
    },
    [activeWorkspaceId, isAuthenticated]
  );

  const startNewConversation = useCallback((workspaceId: string | null = null): Conversation => {
    const conv = createEmptyConversation(workspaceId);
    setConversations((prev) => [conv, ...prev]);
    setActiveConversationId(conv.conversation_id);
    setActiveWorkspaceId(workspaceId);
    return conv;
  }, []);

  const selectConversation = useCallback((conversationId: string) => {
    setActiveConversationId(conversationId);
    setConversations((prev) => {
      const found = prev.find((c) => c.conversation_id === conversationId);
      if (found) {
        setActiveWorkspaceId(found.workspace_id);
      }
      return prev;
    });
  }, []);

  const appendMessageToConversation = useCallback(
    (conversationId: string, msg: Message, targetUrl?: string | null) => {
      const now = new Date().toISOString();
      setConversations((prev) =>
        prev.map((c) => {
          if (c.conversation_id !== conversationId) return c;
          const nextMsgs = [...c.messages, msg];
          const nextUrl = targetUrl !== undefined ? targetUrl : c.target_url;
          const isDefaultTitle =
            c.title === 'New Audit Conversation' || c.title.startsWith('Website Audit -');
          const nextTitle =
            isDefaultTitle && msg.sender === 'user'
              ? deriveConversationTitle(nextMsgs, nextUrl)
              : c.title;
          return {
            ...c,
            messages: nextMsgs,
            target_url: nextUrl,
            title: nextTitle,
            updated_at: now,
          };
        })
      );
    },
    []
  );

  const setConversationTargetUrl = useCallback((conversationId: string, url: string | null) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.conversation_id === conversationId
          ? { ...c, target_url: url, updated_at: new Date().toISOString() }
          : c
      )
    );
  }, []);

  const renameConversation = useCallback((conversationId: string, nextTitle: string) => {
    const trimmed = nextTitle.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.conversation_id === conversationId
          ? { ...c, title: trimmed, updated_at: new Date().toISOString() }
          : c
      )
    );
    if (isAuthenticated) {
      updateConversationApi(conversationId, { title: trimmed }).catch(() => {});
    }
  }, [isAuthenticated]);

  const moveConversationToWorkspace = useCallback(
    (conversationId: string, workspaceId: string | null) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.conversation_id === conversationId
            ? { ...c, workspace_id: workspaceId, updated_at: new Date().toISOString() }
            : c
        )
      );
      if (workspaceId) {
        setWorkspaces((prev) =>
          prev.map((w) => (w.workspace_id === workspaceId ? { ...w, expanded: true } : w))
        );
      }
      if (activeConversation?.conversation_id === conversationId) {
        setActiveWorkspaceId(workspaceId);
      }
      if (isAuthenticated) {
        updateConversationApi(conversationId, { workspace_id: workspaceId }).catch(() => {});
      }
    },
    [activeConversation, isAuthenticated]
  );

  const deleteConversation = useCallback((conversationId: string) => {
    if (isAuthenticated) {
      deleteConversationApi(conversationId).catch(() => {});
    }
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.conversation_id !== conversationId);
      if (remaining.length === 0) {
        const fresh = createEmptyConversation(null);
        setActiveConversationId(fresh.conversation_id);
        setActiveWorkspaceId(null);
        return [fresh];
      }
      setActiveConversationId((curr) =>
        curr === conversationId ? remaining[0].conversation_id : curr
      );
      return remaining;
    });
  }, [isAuthenticated]);

  const addGuidelineDocument = useCallback((doc: GuidelineDocument) => {
    setGuidelines((prev) => [doc, ...prev]);
  }, []);

  const removeGuidelineDocument = useCallback((docId: string) => {
    setGuidelines((prev) => prev.filter((g) => g.id !== docId));
  }, []);

  // Only show standalone conversations with at least 1 message (or currently active if non-empty, or let's show all standalone conversations that have messages so empty fresh drafts don't clutter History!)
  const historyConversations = conversations
    .filter((c) => c.workspace_id === null && c.messages.length > 0)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  return {
    workspaces,
    conversations,
    historyConversations,
    activeConversation,
    activeWorkspaceId,
    setActiveWorkspaceId,
    guidelines,
    createWorkspace,
    renameWorkspace,
    toggleWorkspaceExpanded,
    deleteWorkspace,
    startNewConversation,
    selectConversation,
    appendMessageToConversation,
    setConversationTargetUrl,
    renameConversation,
    moveConversationToWorkspace,
    deleteConversation,
    addGuidelineDocument,
    removeGuidelineDocument,
  };
}
