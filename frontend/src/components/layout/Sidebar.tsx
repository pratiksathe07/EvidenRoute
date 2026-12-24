import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Plus,
  Database,
  Settings,
  Route,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import { getRetrievalHealth } from '../../api/client';
import type { RetrievalHealthResponse } from '../../types';
import type { ChatSession } from '../../types/chat';
import './Sidebar.css';

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  isMobileOpen: boolean;
  closeMobileMenu: () => void;
  sessions: ChatSession[];
  activeSessionId: string;
  onNewChat: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  closeMobileMenu,
  sessions,
  activeSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
}) => {
  const location = useLocation();
  const [health, setHealth] = useState<RetrievalHealthResponse | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(false);
  const [hasChecked, setHasChecked] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    const probe = () => {
      getRetrievalHealth({ timeoutMs: 6000 })
        .then((data) => {
          if (!mounted) return;
          setHealth(data);
          setIsOnline(data.status === 'operational' || data.status === 'healthy');
          setHasChecked(true);
        })
        .catch(() => {
          if (!mounted) return;
          setIsOnline(false);
          setHasChecked(true);
        });
    };

    probe();
    const interval = globalThis.setInterval(probe, 20000);
    return () => {
      mounted = false;
      globalThis.clearInterval(interval);
    };
  }, []);

  const retrievalMode = health?.active_retrieval_mode ?? 'lexical_only';
  const chunkCount = health?.ingestion_status?.total_chunks_indexed;

  return (
    <>
      {isMobileOpen && (
        <div className="sidebar-mobile-backdrop" onClick={closeMobileMenu} />
      )}

      <aside
        className={`app-sidebar ${isCollapsed ? 'collapsed' : ''} ${
          isMobileOpen ? 'mobile-open' : ''
        }`}
      >
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="brand-logo-container">
            <div className="brand-logo-icon">
              <Route size={19} />
            </div>
            {!isCollapsed && (
              <div className="brand-text">
                <span className="brand-title">
                  Eviden<span className="brand-accent">Route</span>
                </span>
                <span className="brand-subtitle">Context Engine</span>
              </div>
            )}
          </div>
        </div>

        {/* Primary Action & Minimal Nav */}
        <div className="sidebar-primary-section">
          <button
            type="button"
            className="sidebar-new-chat-btn"
            onClick={onNewChat}
            title="New Chat"
          >
            <Plus size={16} />
            {!isCollapsed && <span>New Chat</span>}
          </button>

          <nav className="sidebar-nav-minimal" aria-label="Primary navigation">
            <NavLink
              to="/resource-ranking"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMobileMenu}
              title={isCollapsed ? 'Resources' : undefined}
            >
              <Database className="nav-icon" size={17} />
              {!isCollapsed && <span className="nav-label">Resources</span>}
            </NavLink>

            <NavLink
              to="/settings"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMobileMenu}
              title={isCollapsed ? 'Settings' : undefined}
            >
              <Settings className="nav-icon" size={17} />
              {!isCollapsed && <span className="nav-label">Settings</span>}
            </NavLink>
          </nav>
        </div>

        {/* Scrollable localStorage Chat History */}
        <div className="sidebar-history-section">
          {!isCollapsed && (
            <>
              <div className="nav-section-label">CHAT HISTORY</div>
              {sessions.length === 0 ? (
                <p className="sidebar-history-empty">No conversations yet.</p>
              ) : (
                <ul className="sidebar-history-list">
                  {sessions.map((session) => {
                    const isActive =
                      location.pathname === '/' && session.id === activeSessionId;
                    return (
                      <li key={session.id} className="sidebar-history-item">
                        <button
                          type="button"
                          className={`history-session-btn ${isActive ? 'is-active' : ''}`}
                          onClick={() => onSelectSession(session.id)}
                          title={session.title}
                        >
                          <MessageSquare size={13} className="history-session-icon" />
                          <span className="history-session-title">{session.title}</span>
                        </button>
                        <button
                          type="button"
                          className="history-delete-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSession(session.id);
                          }}
                          aria-label={`Delete chat "${session.title}"`}
                          title="Delete chat"
                        >
                          <Trash2 size={13} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>

        {/* Bottom Backend Status Pill */}
        <div className="sidebar-bottom-status">
          <div
            className={`sidebar-status-pill ${
              !hasChecked ? 'checking' : isOnline ? 'online' : 'offline'
            }`}
            title={
              isOnline
                ? `Backend online · ${retrievalMode}${
                    chunkCount !== undefined ? ` · ${chunkCount} chunks` : ''
                  }`
                : 'Backend offline (port 8000)'
            }
          >
            <span className="sidebar-status-dot" />
            {!isCollapsed && (
              <span className="sidebar-status-text">
                {!hasChecked
                  ? 'Checking API…'
                  : isOnline
                  ? `${retrievalMode}${chunkCount !== undefined ? ` · ${chunkCount}` : ''}`
                  : 'Backend offline'}
              </span>
            )}
          </div>
        </div>

        {/* Collapse / Expand Toggle */}
        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        </button>
      </aside>
    </>
  );
};
