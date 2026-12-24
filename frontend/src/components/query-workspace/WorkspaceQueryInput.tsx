import React, { useEffect, useRef } from 'react';
import {
  Send,
  RotateCcw,
  CornerDownLeft,
  AlertCircle,
  Zap,
  Clock,
  ShieldCheck,
  Ban,
} from 'lucide-react';
import './WorkspaceQueryInput.css';

export interface DemoPreset {
  id: string;
  label: string;
  query: string;
  tag: string;
  description: string;
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'payment-api',
    label: 'Payment API Failure',
    query: 'Why did the payment API fail after deployment?',
    tag: 'Incident · Answer',
    description: 'Cross-source incident diagnosis across specs, tickets, and war-room logs.',
  },
  {
    id: 'sla-temporal',
    label: 'SLA Temporal Update',
    query: 'How does the 2024 SLA outage credit differ from the 2025 SLA revision?',
    tag: 'Temporal · Conflict',
    description: 'Tests superseded 2024 SLA policy vs updated 2025 revision.',
  },
  {
    id: 'stress-test',
    label: 'Evidence Stress Test',
    query: 'Can enterprise clients get an evaluation refund beyond the standard 14 days?',
    tag: 'Counter-Evidence',
    description: 'Triggers bounded counter-evidence search and reliability verification.',
  },
  {
    id: 'unrelated-abstain',
    label: 'Unrelated Query (Abstain)',
    query: 'How do quantum hyperspace engines calibrate on Mars?',
    tag: 'Early Exit · Abstain',
    description: 'Selects zero sources for early exit and 100% budget preservation.',
  },
];

interface WorkspaceQueryInputProps {
  query: string;
  setQuery: (q: string) => void;
  onSubmit: (question: string) => void;
  onClear: () => void;
  isLoading: boolean;
  validationError?: string | null;
  backendError?: string | null;
}

function getPresetIcon(id: string) {
  switch (id) {
    case 'payment-api':
      return <Zap size={13} />;
    case 'sla-temporal':
      return <Clock size={13} />;
    case 'stress-test':
      return <ShieldCheck size={13} />;
    case 'unrelated-abstain':
    default:
      return <Ban size={13} />;
  }
}

export const WorkspaceQueryInput: React.FC<WorkspaceQueryInputProps> = ({
  query,
  setQuery,
  onSubmit,
  onClear,
  isLoading,
  validationError,
  backendError,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading && query.trim()) {
        onSubmit(query.trim());
      }
    }
  };

  const handleSelectPreset = (preset: DemoPreset) => {
    if (isLoading) return;
    setQuery(preset.query);
    onSubmit(preset.query);
  };

  const normalizedQuery = query.trim().toLowerCase();

  return (
    <div className="workspace-input-card">
      <div className="workspace-input-header">
        <span className="workspace-input-label">Query</span>
        <span className="workspace-input-shortcut-hint">
          <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to run
        </span>
      </div>

      <div className={`workspace-textarea-wrapper ${validationError ? 'has-error' : ''}`}>
        <textarea
          ref={textareaRef}
          className="workspace-textarea"
          placeholder="Ask a question across documentation, incident tickets, and team conversations..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          rows={2}
          id="workspace-query-textarea"
        />

        <div className="workspace-input-actions">
          {query.trim().length > 0 && (
            <button
              type="button"
              className="workspace-btn-clear"
              onClick={onClear}
              disabled={isLoading}
              title="Clear input"
              id="workspace-clear-btn"
            >
              <RotateCcw size={13} />
              <span>Clear</span>
            </button>
          )}

          <button
            type="button"
            className="workspace-btn-submit"
            onClick={() => onSubmit(query.trim())}
            disabled={isLoading || !query.trim()}
            id="workspace-submit-btn"
          >
            {isLoading ? (
              <>
                <span className="workspace-spinner" />
                <span>Running…</span>
              </>
            ) : (
              <>
                <Send size={13} />
                <span>Run Query</span>
                <CornerDownLeft size={12} className="btn-shortcut-icon" />
              </>
            )}
          </button>
        </div>
      </div>

      {validationError && (
        <div className="workspace-input-error" role="alert">
          <AlertCircle size={14} />
          <span>{validationError}</span>
        </div>
      )}

      {backendError && (
        <div className="workspace-backend-error" role="alert">
          <AlertCircle size={14} />
          <span>{backendError}</span>
        </div>
      )}

      {/* 4 One-Click Demo Preset Bar */}
      <div className="workspace-presets-container" role="group" aria-label="Demo scenario presets">
        <div className="workspace-presets-label">Demo Scenarios</div>
        <div className="workspace-presets-grid">
          {DEMO_PRESETS.map((preset) => {
            const isActive = normalizedQuery === preset.query.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                className={`workspace-preset-card ${isActive ? 'preset-active' : ''}`}
                onClick={() => handleSelectPreset(preset)}
                disabled={isLoading}
                title={`${preset.description} — "${preset.query}"`}
              >
                <div className="preset-card-top">
                  <span className="preset-card-icon">{getPresetIcon(preset.id)}</span>
                  <span className="preset-card-tag">{preset.tag}</span>
                </div>
                <span className="preset-card-title">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
