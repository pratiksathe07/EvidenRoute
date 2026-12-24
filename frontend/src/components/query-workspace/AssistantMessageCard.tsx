import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Search,
  XCircle,
  ChevronDown,
  ChevronUp,
  Layers,
  FileSearch,
  ShieldAlert,
  ArrowRight,
  Ban,
} from 'lucide-react';
import { EvidenceExplorerPanel } from './EvidenceExplorerPanel';
import { ConflictSufficiencyPanel } from './ConflictSufficiencyPanel';
import type { WorkspaceExecutionResult } from '../../types/queryWorkspace';
import './AssistantMessageCard.css';

interface AssistantMessageCardProps {
  execution: WorkspaceExecutionResult;
}

type InspectorTab = 'sources' | 'evidence' | 'conflicts';

function getVerdictMeta(execution: WorkspaceExecutionResult) {
  const rawAction = (
    execution.answerReadiness?.recommended_action ||
    execution.sufficiency?.recommended_action ||
    execution.outcome ||
    'abstain'
  ).toLowerCase();

  switch (rawAction) {
    case 'answer':
      return {
        label: 'Answer Ready',
        cls: 'verdict-answer',
        icon: <CheckCircle2 size={13} />,
      };
    case 'clarify':
      return {
        label: 'Clarify',
        cls: 'verdict-caution',
        icon: <HelpCircle size={13} />,
      };
    case 'retrieve_more':
      return {
        label: 'Retrieve More',
        cls: 'verdict-caution',
        icon: <Search size={13} />,
      };
    case 'abstain':
    default:
      return {
        label: 'Abstain',
        cls: 'verdict-abstain',
        icon: <XCircle size={13} />,
      };
  }
}

export const AssistantMessageCard: React.FC<AssistantMessageCardProps> = ({ execution }) => {
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<InspectorTab>('evidence');

  const verdict = getVerdictMeta(execution);

  const evidenceList = execution.retrievedEvidence ?? [];
  const conflictsList = execution.conflicts ?? [];
  const selectedSources = execution.rawRetrieveResponse?.selected_sources ?? [];
  const skippedSources = execution.rawRetrieveResponse?.skipped_sources ?? [];
  const totalSources = selectedSources.length + skippedSources.length;

  // Compact inline metrics
  const sufficiencyPct =
    execution.sufficiency !== undefined
      ? `${Math.round(execution.sufficiency.sufficiency_score * 100)}%`
      : '—';
  const sourcesSkippedText =
    totalSources > 0 ? `${skippedSources.length}/${totalSources}` : '0';
  const conflictsCount = conflictsList.length;
  const hasPruning = Boolean(
    execution.prunedContext && execution.prunedContext.original_sentence_count > 0
  );
  const compressionPct = hasPruning
    ? `${Math.max(0, Math.round((1 - (execution.prunedContext?.compression_ratio ?? 1)) * 100))}%`
    : '0%';

  // Hero answer text
  const answerText =
    execution.finalAnswer?.trim() ||
    execution.abstentionReason?.trim() ||
    execution.primaryJustification?.trim() ||
    'No answer was generated from the available sources.';

  // Deduplicated inline citation chips
  const citationChips: { key: string; label: string; title: string }[] = [];
  const seenCitations = new Set<string>();
  for (const p of evidenceList) {
    const label = p.citation?.trim() || `${p.source_id} §${p.chunk_index + 1}`;
    if (!seenCitations.has(label)) {
      seenCitations.add(label);
      citationChips.push({
        key: p.chunk_id || label,
        label,
        title: `${p.source_name || p.source_id} — ${p.title || ''}`.trim(),
      });
    }
  }
  const visibleCitations = citationChips.slice(0, 6);
  const hiddenCitationCount = Math.max(0, citationChips.length - visibleCitations.length);

  const retrievalMode = execution.rawRetrieveResponse?.retrieval_mode || 'lexical_only';

  const handleOpenEvidenceTab = () => {
    setIsInspectorOpen(true);
    setActiveTab('evidence');
  };

  return (
    <article className="assistant-card">
      {/* Top Row: Calm Verdict Badge + Compact Inline Metrics */}
      <div className="assistant-card-top">
        <span className={`assistant-verdict-pill ${verdict.cls}`}>
          {verdict.icon}
          <span>{verdict.label}</span>
        </span>

        <div className="assistant-inline-metrics" aria-label="Query metrics">
          <span className="inline-metric">
            <span className="metric-k">Sufficiency</span>
            <span className="metric-v">{sufficiencyPct}</span>
          </span>
          <span className="metric-sep" aria-hidden="true">·</span>
          <span className="inline-metric">
            <span className="metric-k">Skipped</span>
            <span className="metric-v">{sourcesSkippedText}</span>
          </span>
          <span className="metric-sep" aria-hidden="true">·</span>
          <span className={`inline-metric ${conflictsCount > 0 ? 'metric-alert' : ''}`}>
            <span className="metric-k">Conflicts</span>
            <span className="metric-v">{conflictsCount}</span>
          </span>
          <span className="metric-sep" aria-hidden="true">·</span>
          <span className="inline-metric">
            <span className="metric-k">Compression</span>
            <span className="metric-v">{compressionPct}</span>
          </span>
        </div>
      </div>

      {/* Hero Answer Copy */}
      <p className="assistant-answer-text">{answerText}</p>

      {/* Subtle Inline Citation Chips */}
      {visibleCitations.length > 0 && (
        <div className="assistant-citations-row" aria-label="Citations">
          {visibleCitations.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className="citation-chip"
              title={chip.title}
              onClick={handleOpenEvidenceTab}
            >
              [{chip.label}]
            </button>
          ))}
          {hiddenCitationCount > 0 && (
            <button
              type="button"
              className="citation-chip citation-chip-more"
              onClick={handleOpenEvidenceTab}
            >
              +{hiddenCitationCount} more
            </button>
          )}
        </div>
      )}

      {/* Collapsible Inspector Bar (collapsed by default) */}
      <div className="assistant-inspector">
        <button
          type="button"
          className={`inspector-toggle-bar ${isInspectorOpen ? 'is-open' : ''}`}
          onClick={() => setIsInspectorOpen((prev) => !prev)}
          aria-expanded={isInspectorOpen}
        >
          <span className="inspector-toggle-label">
            <span>Inspect Evidence &amp; Trace</span>
            <span className="inspector-toggle-meta">
              {selectedSources.length} selected · {evidenceList.length} passages ·{' '}
              {execution.executionTimeMs} ms
            </span>
          </span>
          {isInspectorOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {isInspectorOpen && (
          <div className="inspector-drawer">
            <div className="inspector-tabs" role="tablist" aria-label="Evidence inspector views">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sources'}
                className={`inspector-tab-btn ${activeTab === 'sources' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('sources')}
              >
                <Layers size={13} />
                <span>Sources &amp; Routing</span>
                <span className="inspector-tab-count">{totalSources}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'evidence'}
                className={`inspector-tab-btn ${activeTab === 'evidence' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('evidence')}
              >
                <FileSearch size={13} />
                <span>Evidence Passages</span>
                <span className="inspector-tab-count">{evidenceList.length}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'conflicts'}
                className={`inspector-tab-btn ${activeTab === 'conflicts' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('conflicts')}
              >
                <ShieldAlert size={13} />
                <span>Conflicts &amp; Sufficiency</span>
                {conflictsCount > 0 && (
                  <span className="inspector-tab-count count-alert">{conflictsCount}</span>
                )}
              </button>
            </div>

            <div className="inspector-tab-panel">
              {activeTab === 'sources' && (
                <div className="routing-summary-view">
                  <div className="routing-meta-row">
                    <span>
                      Mode: <code>{retrievalMode}</code>
                    </span>
                    <span>
                      Source calls:{' '}
                      <strong>
                        {execution.budgetStatus.callsConsumed} / {execution.budgetStatus.callsMax}
                      </strong>
                    </span>
                    <span>
                      Tokens:{' '}
                      <strong>{execution.budgetStatus.tokensConsumed.toLocaleString()}</strong>
                    </span>
                  </div>

                  <div className="routing-columns">
                    <div className="routing-col">
                      <div className="routing-col-head">
                        <ArrowRight size={13} className="routing-icon-selected" />
                        <span>Selected Sources ({selectedSources.length})</span>
                      </div>
                      {selectedSources.length === 0 ? (
                        <p className="routing-empty">
                          No sources selected — early exit preserved 100% of retrieval budget.
                        </p>
                      ) : (
                        <ul className="routing-list">
                          {selectedSources.map((id) => (
                            <li key={id} className="routing-chip chip-selected">
                              <code>{id}</code>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="routing-col">
                      <div className="routing-col-head">
                        <Ban size={13} className="routing-icon-skipped" />
                        <span>Skipped Sources ({skippedSources.length})</span>
                      </div>
                      {skippedSources.length === 0 ? (
                        <p className="routing-empty">No sources were skipped for this query.</p>
                      ) : (
                        <ul className="routing-list">
                          {skippedSources.map((id) => (
                            <li key={id} className="routing-chip chip-skipped">
                              <code>{id}</code>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'evidence' && (
                <EvidenceExplorerPanel evidenceList={evidenceList} />
              )}

              {activeTab === 'conflicts' && (
                <ConflictSufficiencyPanel
                  conflicts={conflictsList}
                  sufficiency={execution.sufficiency}
                  prunedContext={execution.prunedContext}
                  answerReadiness={
                    execution.answerReadiness ??
                    execution.rawRetrieveResponse?.answer_readiness ??
                    undefined
                  }
                  counterEvidence={execution.counterEvidence}
                  evidenceReliability={execution.evidenceReliability}
                  retrievedEvidenceCount={evidenceList.length}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
};

export default AssistantMessageCard;
