/**
 * EvidenRoute - Chat Session Types & localStorage Persistence
 */

import type { WorkspaceExecutionResult } from './queryWorkspace';

export type ChatMessage =
  | { id: string; role: 'user'; text: string; timestamp: string }
  | { id: string; role: 'assistant'; execution: WorkspaceExecutionResult; timestamp: string }
  | {
      id: string;
      role: 'error';
      failedQuery: string;
      title: string;
      message: string;
      isOffline: boolean;
      timestamp: string;
    };

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const STORAGE_KEY = 'evidenroute_chat_sessions_v1';
const MAX_STORED_SESSIONS = 30;

export function createSessionId(): string {
  return `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function deriveSessionTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === 'user');
  if (!firstUser || firstUser.role !== 'user') return 'New chat';
  const clean = firstUser.text.trim().replace(/\s+/g, ' ');
  return clean.length > 48 ? `${clean.slice(0, 48)}…` : clean;
}

export function loadChatSessions(): ChatSession[] {
  try {
    const raw = globalThis.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is ChatSession =>
        Boolean(
          s &&
            typeof s === 'object' &&
            typeof (s as ChatSession).id === 'string' &&
            Array.isArray((s as ChatSession).messages)
        )
    );
  } catch {
    return [];
  }
}

export function saveChatSessions(sessions: ChatSession[]): void {
  try {
    const trimmed = sessions.slice(0, MAX_STORED_SESSIONS);
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota or private-browsing errors cleanly
  }
}
