import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import {
  createSessionId,
  deriveSessionTitle,
  loadChatSessions,
  saveChatSessions,
  type ChatMessage,
  type ChatSession,
} from '../../types/chat';
import './MainLayout.css';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Ask EvidenRoute',
  '/resource-ranking': 'Resources',
  '/source-selection': 'Resources',
  '/evaluation': 'Evaluation',
  '/evidence-explorer': 'Evidence Explorer',
  '/settings': 'Settings',
};

const CHAT_ROUTES = new Set(['/']);

export interface ChatOutletContext {
  activeSessionId: string;
  messages: ChatMessage[];
  updateMessages: (
    sessionId: string,
    updater: (prev: ChatMessage[]) => ChatMessage[]
  ) => void;
}

export const MainLayout: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  const [sessions, setSessions] = useState<ChatSession[]>(() => loadChatSessions());
  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    const existing = loadChatSessions();
    return existing[0]?.id ?? createSessionId();
  });

  const location = useLocation();
  const navigate = useNavigate();

  // Persist sessions to localStorage whenever they change
  useEffect(() => {
    saveChatSessions(sessions);
  }, [sessions]);

  const currentTitle = PAGE_TITLES[location.pathname] || 'Ask EvidenRoute';
  const isChatRoute = CHAT_ROUTES.has(location.pathname);

  const activeMessages: ChatMessage[] =
    sessions.find((s) => s.id === activeSessionId)?.messages ?? [];

  const updateMessages = useCallback(
    (sessionId: string, updater: (prev: ChatMessage[]) => ChatMessage[]) => {
      setSessions((prev) => {
        const idx = prev.findIndex((s) => s.id === sessionId);
        const now = new Date().toISOString();

        if (idx === -1) {
          const nextMsgs = updater([]);
          if (nextMsgs.length === 0) return prev;
          const created: ChatSession = {
            id: sessionId,
            title: deriveSessionTitle(nextMsgs),
            createdAt: now,
            updatedAt: now,
            messages: nextMsgs,
          };
          return [created, ...prev];
        }

        const existing = prev[idx];
        const nextMsgs = updater(existing.messages);
        if (nextMsgs.length === 0) {
          return prev.filter((s) => s.id !== sessionId);
        }

        const updated: ChatSession = {
          ...existing,
          title: deriveSessionTitle(nextMsgs),
          updatedAt: now,
          messages: nextMsgs,
        };

        const rest = prev.filter((s) => s.id !== sessionId);
        return [updated, ...rest];
      });
    },
    []
  );

  const handleNewChat = useCallback(() => {
    setActiveSessionId(createSessionId());
    setIsMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
    }
  }, [location.pathname, navigate]);

  const handleSelectSession = useCallback(
    (sessionId: string) => {
      setActiveSessionId(sessionId);
      setIsMobileOpen(false);
      if (location.pathname !== '/') {
        navigate('/');
      }
    },
    [location.pathname, navigate]
  );

  const handleDeleteSession = useCallback(
    (sessionId: string) => {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) {
        setActiveSessionId(createSessionId());
      }
    },
    [activeSessionId]
  );

  const outletContext: ChatOutletContext = {
    activeSessionId,
    messages: activeMessages,
    updateMessages,
  };

  return (
    <div className="main-layout-container">
      <Sidebar
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        isMobileOpen={isMobileOpen}
        closeMobileMenu={() => setIsMobileOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
      />

      <div className="main-content-wrapper">
        <Header
          pageTitle={currentTitle}
          onToggleMobileMenu={() => setIsMobileOpen((prev) => !prev)}
        />

        <main
          className={`page-content-scrollable ${isChatRoute ? 'page-content-chat' : ''}`}
        >
          <Outlet context={outletContext} />
        </main>
      </div>
    </div>
  );
};
