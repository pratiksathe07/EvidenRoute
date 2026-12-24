import React, { useState, useEffect } from 'react';
import { Menu } from 'lucide-react';
import { getRetrievalHealth } from '../../api/client';
import type { RetrievalHealthResponse } from '../../types';
import './Header.css';

interface HeaderProps {
  pageTitle: string;
  onToggleMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  pageTitle,
  onToggleMobileMenu,
}) => {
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
    <header className="app-header">
      {/* Left: Mobile Toggle + Editorial Title */}
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleMobileMenu}
          aria-label="Open mobile menu"
        >
          <Menu size={19} />
        </button>
        <div className="header-title-group">
          <span className="header-brand-mark">EvidenRoute</span>
          <span className="header-title-divider" aria-hidden="true">/</span>
          <h1 className="header-page-title">{pageTitle}</h1>
        </div>
      </div>

      {/* Right: Subtle Retrieval Mode + Chunk Count Status */}
      <div className="header-right">
        <div
          className={`editorial-status-pill ${
            !hasChecked ? 'checking' : isOnline ? 'online' : 'offline'
          }`}
          title={
            isOnline
              ? `Backend operational · Retrieval mode: ${retrievalMode}${
                  chunkCount !== undefined ? ` · ${chunkCount} indexed chunks` : ''
                }`
              : 'Waiting for FastAPI backend connection on port 8000'
          }
        >
          <span className="editorial-status-dot" />
          <span className="editorial-status-mode">
            {!hasChecked ? 'Checking…' : isOnline ? retrievalMode : 'offline'}
          </span>
          {isOnline && chunkCount !== undefined && (
            <>
              <span className="editorial-status-sep" aria-hidden="true">·</span>
              <span className="editorial-status-chunks">
                {chunkCount.toLocaleString()} chunks
              </span>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
