import React, { useState, useRef, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Send,
  Trash2,
  WifiOff,
  AlertCircle,
  RotateCw,
  Zap,
  Clock,
  ShieldCheck,
  Ban,
} from 'lucide-react';
import { API_BASE_URL } from '../api/client';
import { executeWorkspaceQuery } from '../services/queryWorkspaceService';
import { DEMO_PRESETS, type DemoPreset } from '../components/query-workspace/WorkspaceQueryInput';
import { AssistantMessageCard } from '../components/query-workspace/AssistantMessageCard';
import type { ChatOutletContext } from '../components/layout/MainLayout';
import './QueryWorkspacePage.css';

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

function formatFriendlyError(rawError: string | null): {
  isOffline: boolean;
  title: string;
  message: string;
} {
  const lower = (rawError || '').toLowerCase();
  const isOffline =
    !rawError ||
    lower.includes('network') ||
    lower.includes('failed to respond') ||
    lower.includes('unreachable') ||
    lower.includes('econnrefused') ||
    lower.includes('timeout');

  if (isOffline) {
    return {
      isOffline: true,
      title: 'Backend Unreachable',
      message: `Could not reach the EvidenRoute API at ${API_BASE_URL}. Confirm the FastAPI server is running, then retry.`,
    };
  }

  const concise = rawError.split('\n')[0].trim().slice(0, 220);
  return {
    isOffline: false,
    title: 'Query Execution Failed',
    message: concise || `The API at ${API_BASE_URL} returned an unexpected error.`,
  };
}

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const QueryWorkspacePage: React.FC = () => {
  const { activeSessionId, messages, updateMessages } =
    useOutletContext<ChatOutletContext>();
  const [inputValue, setInputValue] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to latest message or loading indicator
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 148)}px`;
  }, [inputValue]);

  const sendMessage = async (rawQuestion: string, options?: { replaceErrorId?: string }) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isLoading) return;

    const targetSessionId = activeSessionId;
    const now = new Date().toISOString();

    if (options?.replaceErrorId) {
      updateMessages(targetSessionId, (prev) =>
        prev.filter((m) => m.id !== options.replaceErrorId)
      );
    } else {
      updateMessages(targetSessionId, (prev) => [
        ...prev,
        { id: createId('u'), role: 'user', text: trimmed, timestamp: now },
      ]);
      setInputValue('');
    }

    setIsLoading(true);

    const result = await executeWorkspaceQuery(trimmed, 5, true);

    if (result.isAvailable && result.data) {
      updateMessages(targetSessionId, (prev) => [
        ...prev,
        {
          id: createId('a'),
          role: 'assistant',
          execution: result.data!,
          timestamp: new Date().toISOString(),
        },
      ]);
    } else {
      const formatted = formatFriendlyError(result.error);
      updateMessages(targetSessionId, (prev) => [
        ...prev,
        {
          id: createId('e'),
          role: 'error',
          failedQuery: trimmed,
          title: formatted.title,
          message: formatted.message,
          isOffline: formatted.isOffline,
          timestamp: new Date().toISOString(),
        },
      ]);
    }

    setIsLoading(false);
    textareaRef.current?.focus();
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  const handleSelectPreset = (preset: DemoPreset) => {
    if (isLoading) return;
    sendMessage(preset.query);
  };

  const handleClearChat = () => {
    if (isLoading) return;
    updateMessages(activeSessionId, () => []);
    setInputValue('');
    textareaRef.current?.focus();
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="chat-workspace">
      {/* Subtle Top Action Strip (visible during an active session) */}
      {hasMessages && (
        <div className="chat-session-bar">
          <div className="chat-session-inner">
            <span className="chat-session-meta">
              {messages.filter((m) => m.role === 'user').length} question
              {messages.filter((m) => m.role === 'user').length === 1 ? '' : 's'} in session
            </span>
            <button
              type="button"
              className="chat-clear-btn"
              onClick={handleClearChat}
              disabled={isLoading}
            >
              <Trash2 size={13} />
              <span>Clear chat</span>
            </button>
          </div>
        </div>
      )}

      {/* Scrollable Conversation Thread */}
      <div className="chat-thread-scroll">
        <div className={`chat-thread-inner ${hasMessages ? '' : 'is-empty'}`}>
          {!hasMessages && !isLoading ? (
            /* Centered Editorial Empty State */
            <section className="chat-empty-state" aria-label="Welcome">
              <span className="chat-empty-eyebrow">Grounded Context Assistant</span>
              <h2 className="chat-empty-title">Ask EvidenRoute why something happened</h2>
              <p className="chat-empty-subtitle">
                Every answer checks registered sources, flags contradictions, scores sufficiency, and keeps the full evidence trail one click away.
              </p>

              <div className="chat-empty-presets" role="group" aria-label="Demo scenario presets">
                {DEMO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="chat-preset-card"
                    onClick={() => handleSelectPreset(preset)}
                    disabled={isLoading}
                    title={preset.query}
                  >
                    <div className="chat-preset-top">
                      <span className="chat-preset-icon">{getPresetIcon(preset.id)}</span>
                      <span className="chat-preset-tag">{preset.tag}</span>
                    </div>
                    <span className="chat-preset-label">{preset.label}</span>
                    <span className="chat-preset-preview">&ldquo;{preset.query}&rdquo;</span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            /* Conversation Messages */
            <div className="chat-messages-list" role="log" aria-live="polite">
              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="chat-row chat-row-user">
                      <div className="user-bubble">{msg.text}</div>
                    </div>
                  );
                }

                if (msg.role === 'error') {
                  return (
                    <div key={msg.id} className="chat-row chat-row-assistant">
                      <div
                        className={`chat-error-card ${msg.isOffline ? 'is-offline' : ''}`}
                        role="alert"
                      >
                        <div className="chat-error-icon">
                          {msg.isOffline ? <WifiOff size={17} /> : <AlertCircle size={17} />}
                        </div>
                        <div className="chat-error-body">
                          <strong>{msg.title}</strong>
                          <p>{msg.message}</p>
                        </div>
                        <button
                          type="button"
                          className="chat-retry-btn"
                          onClick={() =>
                            sendMessage(msg.failedQuery, { replaceErrorId: msg.id })
                          }
                          disabled={isLoading}
                        >
                          <RotateCw size={13} />
                          <span>Retry</span>
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="chat-row chat-row-assistant">
                    <AssistantMessageCard execution={msg.execution} />
                  </div>
                );
              })}

              {isLoading && (
                <div className="chat-row chat-row-assistant">
                  <div className="assistant-loading-card" role="status" aria-live="polite">
                    <span className="chat-typing-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    <span className="chat-loading-text">
                      Routing sources, scoring evidence &amp; checking conflicts…
                    </span>
                  </div>
                </div>
              )}

              <div ref={threadEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom Chat Composer */}
      <footer className="chat-composer-dock">
        <div className="chat-composer-inner">
          {hasMessages && (
            <div className="composer-quick-presets" role="group" aria-label="Quick demo presets">
              {DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="quick-preset-chip"
                  onClick={() => handleSelectPreset(preset)}
                  disabled={isLoading}
                  title={preset.query}
                >
                  {getPresetIcon(preset.id)}
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          )}

          <div className="composer-input-box">
            <textarea
              ref={textareaRef}
              className="composer-textarea"
              placeholder="Ask a follow-up question or investigate an incident…"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleComposerKeyDown}
              disabled={isLoading}
              rows={1}
              aria-label="Chat message"
            />
            <button
              type="button"
              className="composer-send-btn"
              onClick={() => sendMessage(inputValue)}
              disabled={isLoading || !inputValue.trim()}
              aria-label="Send message"
            >
              <Send size={15} />
              <span>Send</span>
            </button>
          </div>

          <div className="composer-hint">
            <span>
              <kbd>Enter</kbd> to send · <kbd>Shift</kbd> + <kbd>Enter</kbd> for newline
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default QueryWorkspacePage;
