import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Shield,
  ShieldCheck,
  FileQuestion,
  Scissors,
  Search,
  ChevronDown,
  ChevronUp,
  Info,
  Clock,
} from 'lucide-react';
import type {
  AnswerReadinessResult,
  ConflictReport,
  CounterEvidenceResult,
  EvidenceReliabilityResult,
  EvidenceSufficiencyResult,
  PrunedContextResult,
} from '../../types';
import './ConflictSufficiencyPanel.css';

interface ConflictSufficiencyPanelProps {
  conflicts: ConflictReport[];
  sufficiency?: EvidenceSufficiencyResult;
  prunedContext?: PrunedContextResult;
  answerReadiness?: AnswerReadinessResult;
  counterEvidence?: CounterEvidenceResult;
  evidenceReliability?: EvidenceReliabilityResult;
  retrievedEvidenceCount?: number;
}

const SUFFICIENCY_DIMENSIONS = [
  { key: 'relevance', label: 'Relevance' },
  { key: 'directness', label: 'Directness' },
  { key: 'coverage', label: 'Coverage' },
  { key: 'authority', label: 'Authority' },
  { key: 'diversity', label: 'Diversity' },
  { key: 'freshness', label: 'Freshness' },
] as const;

function formatLabel(value?: string | null): string {
  if (!value) return 'Unknown';
  return value.replace(/_/g, ' ');
}

function getBasename(filePath?: string): string {
  if (!filePath) return 'record';
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] || filePath;
}

function getActionMeta(action?: string) {
  const normalized = (action || '').toLowerCase();
  switch (normalized) {
    case 'answer':
      return {
        label: 'Answer',
        tone: 'tone-answer',
        icon: <CheckCircle2 size={16} />,
      };
    case 'clarify':
      return {
        label: 'Clarify',
        tone: 'tone-caution',
        icon: <HelpCircle size={16} />,
      };
    case 'retrieve_more':
      return {
        label: 'Retrieve More',
        tone: 'tone-caution',
        icon: <Search size={16} />,
      };
    case 'abstain':
    default:
      return {
        label: 'Abstain',
        tone: 'tone-abstain',
        icon: <XCircle size={16} />,
      };
  }
}

function getSufficiencyTone(status?: string): string {
  const s = (status || '').toLowerCase();
  if (s === 'sufficient') return 'status-sufficient';
  if (s === 'partially_sufficient') return 'status-partial';
  if (s === 'conflicted') return 'status-conflicted';
  return 'status-insufficient';
}

function getConflictTypeTone(type?: string): string {
  switch ((type || '').toLowerCase()) {
    case 'direct_contradiction':
      return 'ctype-direct';
    case 'temporal_supersedence':
      return 'ctype-temporal';
    case 'version_divergence':
      return 'ctype-version';
    case 'status_progression':
      return 'ctype-status';
    case 'contextual_difference':
    default:
      return 'ctype-context';
  }
}

function getSeverityMeta(severity?: string) {
  const s = (severity || '').toLowerCase();
  if (s === 'critical' || s === 'high') {
    return { label: 'Critical', cls: 'sev-critical' };
  }
  if (s === 'warning' || s === 'medium') {
    return { label: 'Warning', cls: 'sev-warning' };
  }
  return { label: 'Info', cls: 'sev-info' };
}

function getReliabilityTone(status?: string): string {
  switch ((status || '').toLowerCase()) {
    case 'high_reliability':
      return 'rel-high';
    case 'moderate_reliability':
      return 'rel-moderate';
    case 'contradicted':
      return 'rel-contradicted';
    case 'unreliable':
    case 'insufficient':
    default:
      return 'rel-low';
  }
}

export const ConflictSufficiencyPanel: React.FC<ConflictSufficiencyPanelProps> = ({
  conflicts,
  sufficiency,
  prunedContext,
  answerReadiness,
  counterEvidence,
  evidenceReliability,
  retrievedEvidenceCount,
}) => {
  const [expandedConflictId, setExpandedConflictId] = useState<string | null>(
    conflicts[0]?.conflict_id ?? null
  );
  const [showAllPrunedDetails, setShowAllPrunedDetails] = useState<boolean>(
    (prunedContext?.pruned_details?.length ?? 0) <= 5
  );

  const toggleConflict = (id: string) => {
    setExpandedConflictId((prev) => (prev === id ? null : id));
  };

  // Answer Readiness derivation (with safe fallbacks)
  const recommendedAction =
    answerReadiness?.recommended_action ||
    sufficiency?.recommended_action ||
    evidenceReliability?.recommended_action ||
    'abstain';
  const actionMeta = getActionMeta(recommendedAction);
  const readinessVerdict =
    answerReadiness?.readiness_verdict ||
    (recommendedAction.toLowerCase() === 'answer'
      ? 'READY_TO_ANSWER'
      : recommendedAction.toLowerCase() === 'clarify'
      ? 'NEEDS_CLARIFICATION'
      : recommendedAction.toLowerCase() === 'retrieve_more'
      ? 'NEEDS_ADDITIONAL_RETRIEVAL'
      : 'ABSTAIN_INSUFFICIENT_EVIDENCE');
  const readinessJustification =
    answerReadiness?.primary_justification ||
    sufficiency?.explanation ||
    evidenceReliability?.explanation ||
    'Evidence evaluated across sufficiency, conflict, and pruning gates.';
  const confidencePct =
    answerReadiness?.confidence_score !== undefined
      ? Math.round(answerReadiness.confidence_score * 100)
      : sufficiency
      ? Math.round(sufficiency.sufficiency_score * 100)
      : null;

  // Sufficiency metrics
  const sufficiencyScore = sufficiency?.sufficiency_score ?? 0;
  const sufficiencyPct = Math.round(sufficiencyScore * 100);
  const sufficiencyStatus = sufficiency?.sufficiency_status || 'insufficient';
  const dimScores = sufficiency?.dimension_scores;
  const conflictPenalty = dimScores?.conflict_penalty ?? 0;
  const missingInfo =
    sufficiency?.missing_information ?? evidenceReliability?.missing_information ?? [];

  // Pruning metrics
  const hasPrunedContext = Boolean(prunedContext);
  const originalPassages = prunedContext?.original_passages_count ?? 0;
  const retainedPassages = prunedContext?.retained_passages_count ?? 0;
  const originalSentences = prunedContext?.original_sentence_count ?? 0;
  const retainedSentences = prunedContext?.retained_sentence_count ?? 0;
  const prunedSentences = prunedContext?.pruned_sentence_count ?? 0;
  const compressionRatio = prunedContext?.compression_ratio ?? 1;
  const prunedPct =
    originalSentences > 0 ? Math.max(0, Math.round((1 - compressionRatio) * 100)) : 0;
  const conflictShielded = prunedContext?.conflict_passages_preserved_count ?? 0;
  const prunedDetails = prunedContext?.pruned_details ?? [];

  const noEvidenceRetrieved =
    retrievedEvidenceCount === 0 || (originalPassages === 0 && !conflicts.length && !sufficiency?.supporting_evidence?.length);

  const showStressSection = Boolean(counterEvidence || evidenceReliability);

  return (
    <div className="cs-panel">
      {/* 1. Answer Readiness Banner */}
      <section className={`readiness-banner ${actionMeta.tone}`} aria-label="Answer readiness verdict">
        <div className="readiness-banner-left">
          <div className="readiness-badge-row">
            <span className="readiness-action-badge">
              {actionMeta.icon}
              <span>Action: {actionMeta.label}</span>
            </span>
            <code className="readiness-verdict-code">{readinessVerdict}</code>
          </div>
          <p className="readiness-justification">{readinessJustification}</p>
        </div>

        {confidencePct !== null && (
          <div className="readiness-confidence-box">
            <span className="readiness-confidence-label">Confidence</span>
            <span className="readiness-confidence-value">{confidencePct}%</span>
          </div>
        )}
      </section>

      {/* 2. Core Two-Column Grid: 6-Dimension Sufficiency & Side-by-Side Conflicts */}
      <div className="cs-core-grid">
        {/* Left: 6-Dimension Sufficiency Breakdown */}
        <section className="cs-card" aria-label="Sufficiency breakdown">
          <div className="cs-card-header">
            <div>
              <h3 className="cs-card-title">Evidence Sufficiency</h3>
              <span className="cs-card-subtitle">6-dimension composite evaluation</span>
            </div>
            <div className="cs-sufficiency-head-meta">
              <span className={`cs-status-pill ${getSufficiencyTone(sufficiencyStatus)}`}>
                {formatLabel(sufficiencyStatus)}
              </span>
              <span className="cs-overall-score">{sufficiencyPct}%</span>
            </div>
          </div>

          <div className="cs-overall-bar-track" aria-hidden="true">
            <div
              className={`cs-bar-fill ${
                sufficiencyScore >= 0.7
                  ? 'fill-teal'
                  : sufficiencyScore >= 0.4
                  ? 'fill-amber'
                  : 'fill-rose'
              }`}
              style={{ width: `${Math.min(Math.max(sufficiencyPct, 0), 100)}%` }}
            />
          </div>

          {/* 6-Dimension Horizontal Bars */}
          {dimScores ? (
            <div className="cs-dimensions-list">
              {SUFFICIENCY_DIMENSIONS.map(({ key, label }) => {
                const rawVal = dimScores[key] ?? 0;
                const pct = Math.round(rawVal * 100);
                return (
                  <div key={key} className="cs-dim-row">
                    <span className="cs-dim-label">{label}</span>
                    <div className="cs-dim-bar-track">
                      <div
                        className={`cs-bar-fill ${
                          rawVal >= 0.7
                            ? 'fill-teal'
                            : rawVal >= 0.4
                            ? 'fill-amber'
                            : 'fill-rose'
                        }`}
                        style={{ width: `${Math.min(Math.max(pct, 0), 100)}%` }}
                      />
                    </div>
                    <span className="cs-dim-pct">{pct}%</span>
                  </div>
                );
              })}

              {conflictPenalty > 0 && (
                <div className="cs-dim-row cs-dim-penalty">
                  <span className="cs-dim-label">Conflict Penalty</span>
                  <div className="cs-dim-bar-track">
                    <div
                      className="cs-bar-fill fill-rose"
                      style={{ width: `${Math.min(Math.round(conflictPenalty * 100), 100)}%` }}
                    />
                  </div>
                  <span className="cs-dim-pct penalty-text">
                    −{Math.round(conflictPenalty * 100)}%
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="cs-inline-empty">
              <Info size={14} />
              <span>Dimension scores were not returned for this run.</span>
            </div>
          )}

          {/* Missing Information */}
          <div className="cs-missing-box">
            <div className="cs-missing-header">
              <FileQuestion size={13} />
              <span>Missing Information</span>
            </div>
            {missingInfo.length === 0 ? (
              <p className="cs-missing-none">
                <CheckCircle2 size={13} />
                <span>No critical coverage gaps flagged.</span>
              </p>
            ) : (
              <ul className="cs-missing-list">
                {missingInfo.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Right: Side-by-Side Conflict Inspector */}
        <section className="cs-card" aria-label="Conflict inspector">
          <div className="cs-card-header">
            <div>
              <h3 className="cs-card-title">Conflict Inspector</h3>
              <span className="cs-card-subtitle">
                Claim-level comparison across sources
              </span>
            </div>
            <span
              className={`cs-count-pill ${
                conflicts.length > 0 ? 'count-flagged' : 'count-clear'
              }`}
            >
              {conflicts.length} {conflicts.length === 1 ? 'conflict' : 'conflicts'}
            </span>
          </div>

          {conflicts.length === 0 ? (
            <div className="cs-empty-state">
              {noEvidenceRetrieved ? (
                <>
                  <Shield size={20} className="cs-empty-icon-muted" />
                  <div>
                    <h4>No Evidence Retrieved to Compare</h4>
                    <p>
                      Source routing returned zero qualifying passages (early exit / budget preserved), so no cross-source comparisons were executed.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <CheckCircle2 size={20} className="cs-empty-icon-teal" />
                  <div>
                    <h4>No Conflicts Detected</h4>
                    <p>
                      Retrieved passages are consistent across evaluated sources with no direct contradictions, version divergences, or temporal supersedences.
                    </p>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="cs-conflicts-list">
              {conflicts.map((conflict, idx) => {
                const isExpanded =
                  expandedConflictId === conflict.conflict_id ||
                  (expandedConflictId === null && idx === 0);
                const severity = getSeverityMeta(conflict.severity);

                return (
                  <article
                    key={conflict.conflict_id || idx}
                    className={`cs-conflict-card ${
                      isExpanded ? 'is-expanded' : ''
                    } ${conflict.is_direct_contradiction ? 'is-direct' : ''}`}
                  >
                    <button
                      type="button"
                      className="cs-conflict-header"
                      onClick={() => toggleConflict(conflict.conflict_id)}
                      aria-expanded={isExpanded}
                    >
                      <div className="cs-conflict-title-row">
                        <AlertTriangle size={14} className="cs-conflict-icon" />
                        <span className="cs-conflict-topic">{conflict.topic}</span>
                        <span className={`cs-severity-chip ${severity.cls}`}>
                          {severity.label}
                        </span>
                      </div>

                      <div className="cs-conflict-meta-row">
                        <span
                          className={`cs-type-tag ${getConflictTypeTone(
                            conflict.conflict_type
                          )}`}
                        >
                          {conflict.conflict_type}
                        </span>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="cs-conflict-body">
                        <p className="cs-conflict-explanation">{conflict.explanation}</p>

                        {conflict.conflicting_passages &&
                          conflict.conflicting_passages.length > 0 && (
                            <div className="cs-claims-grid">
                              {conflict.conflicting_passages.map((passage, pIdx) => (
                                <div key={`${passage.chunk_id}-${pIdx}`} className="cs-claim-card">
                                  <div className="cs-claim-header">
                                    <span className="cs-claim-source">
                                      {passage.source_name || passage.source_id}
                                    </span>
                                    <code className="cs-claim-source-id">
                                      {passage.source_id}
                                    </code>
                                  </div>
                                  <p className="cs-claim-statement">
                                    &ldquo;{passage.statement}&rdquo;
                                  </p>
                                  <div className="cs-claim-footer">
                                    {passage.citation && (
                                      <code className="cs-claim-citation">
                                        {passage.citation}
                                      </code>
                                    )}
                                    {passage.timestamp && (
                                      <span className="cs-claim-time">
                                        <Clock size={11} />
                                        {passage.timestamp}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                        {conflict.resolution_hint && (
                          <div className="cs-resolution-hint">
                            <Info size={13} />
                            <span>
                              <strong>Resolution note:</strong> {conflict.resolution_hint}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 3. Context Pruning & Conflict-Shielding Audit */}
      <section className="cs-card" aria-label="Context pruning and conflict shielding audit">
        <div className="cs-card-header">
          <div className="cs-card-header-with-icon">
            <Scissors size={15} className="cs-section-icon-navy" />
            <div>
              <h3 className="cs-card-title">Context Pruning &amp; Conflict-Shielding Audit</h3>
              <span className="cs-card-subtitle">
                Sentence deduplication and budget compression preserving citations and conflicts
              </span>
            </div>
          </div>

          {hasPrunedContext && originalSentences > 0 && (
            <span className="cs-ratio-chip">
              ratio <code>{compressionRatio.toFixed(2)}</code>
            </span>
          )}
        </div>

        {!hasPrunedContext || originalPassages === 0 ? (
          <div className="cs-inline-empty">
            <Info size={14} />
            <span>
              No passages were queued for context pruning (early exit or zero chunks retrieved).
            </span>
          </div>
        ) : (
          <>
            <div className="cs-pruning-stats-grid">
              <div className="cs-prune-stat">
                <span className="cs-prune-label">Compression</span>
                <span className="cs-prune-val">{prunedPct}% pruned</span>
                <span className="cs-prune-sub">
                  ratio {compressionRatio.toFixed(2)}
                </span>
              </div>
              <div className="cs-prune-stat">
                <span className="cs-prune-label">Sentences Retained</span>
                <span className="cs-prune-val">
                  {retainedSentences} / {originalSentences}
                </span>
                <span className="cs-prune-sub">
                  {prunedSentences} pruned
                </span>
              </div>
              <div className="cs-prune-stat">
                <span className="cs-prune-label">Passages Retained</span>
                <span className="cs-prune-val">
                  {retainedPassages} / {originalPassages}
                </span>
                <span className="cs-prune-sub">
                  {originalPassages - retainedPassages} omitted
                </span>
              </div>
              <div className="cs-prune-stat cs-prune-shield-stat">
                <span className="cs-prune-label">
                  <ShieldCheck size={12} />
                  Conflict-Shielded
                </span>
                <span className="cs-prune-val">{conflictShielded}</span>
                <span className="cs-prune-sub">
                  {conflictShielded === 1 ? 'passage protected' : 'passages protected'}
                </span>
              </div>
            </div>

            {prunedDetails.length > 0 ? (
              <div className="cs-pruned-details-section">
                <button
                  type="button"
                  className="cs-pruned-toggle-btn"
                  onClick={() => setShowAllPrunedDetails((prev) => !prev)}
                  aria-expanded={showAllPrunedDetails}
                >
                  <span>
                    Pruned Items Audit ({prunedDetails.length})
                  </span>
                  {showAllPrunedDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                {showAllPrunedDetails && (
                  <ul className="cs-pruned-list">
                    {prunedDetails.map((detail, idx) => (
                      <li key={`${detail.chunk_id}-${idx}`} className="cs-pruned-row">
                        <div className="cs-pruned-row-meta">
                          <span className="cs-prune-reason-tag">
                            {formatLabel(detail.reason)}
                          </span>
                          <code className="cs-prune-file">
                            {getBasename(detail.original_file_path)}
                          </code>
                          <code className="cs-prune-chunk">{detail.chunk_id}</code>
                        </div>
                        <p className="cs-pruned-sentence">&ldquo;{detail.sentence}&rdquo;</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="cs-no-pruned-note">
                <CheckCircle2 size={13} />
                <span>All sentences were unique and fit within the active context budget.</span>
              </p>
            )}
          </>
        )}
      </section>

      {/* 4. Stress-Test & Counter-Evidence Section (Conditional) */}
      {showStressSection && (
        <section className="cs-card cs-stress-card" aria-label="Evidence stress test and reliability">
          <div className="cs-card-header">
            <div className="cs-card-header-with-icon">
              <Search size={15} className="cs-section-icon-teal" />
              <div>
                <h3 className="cs-card-title">Stress Test &amp; Reliability</h3>
                <span className="cs-card-subtitle">
                  Counter-evidence verification and independent source corroboration
                </span>
              </div>
            </div>
            {evidenceReliability && (
              <span className={`cs-reliability-pill ${getReliabilityTone(evidenceReliability.status)}`}>
                {formatLabel(evidenceReliability.status)} ·{' '}
                {Math.round(evidenceReliability.reliability_score * 100)}%
              </span>
            )}
          </div>

          <div className="cs-stress-grid">
            {evidenceReliability && (
              <div className="cs-stress-block">
                <h4 className="cs-stress-block-title">Evidence Reliability</h4>
                <p className="cs-stress-text">{evidenceReliability.explanation}</p>
                <div className="cs-stress-metrics">
                  <span>
                    Supporting: <strong>{evidenceReliability.supporting_evidence_count}</strong>
                  </span>
                  <span>
                    Contradictory: <strong>{evidenceReliability.contradictory_evidence_count}</strong>
                  </span>
                  <span>
                    Independent Sources:{' '}
                    <strong>{evidenceReliability.independent_sources_count}</strong>
                  </span>
                </div>
                {evidenceReliability.independent_source_ids.length > 0 && (
                  <div className="cs-source-chips-row">
                    {evidenceReliability.independent_source_ids.map((id) => (
                      <code key={id} className="cs-source-chip">
                        {id}
                      </code>
                    ))}
                  </div>
                )}
                {evidenceReliability.confidence_limitations.length > 0 && (
                  <ul className="cs-limitations-list">
                    {evidenceReliability.confidence_limitations.map((lim, idx) => (
                      <li key={idx}>{lim}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {counterEvidence && (
              <div className="cs-stress-block">
                <div className="cs-stress-block-head">
                  <h4 className="cs-stress-block-title">Counter-Evidence Search</h4>
                  <span className="cs-impact-tag">
                    Impact: {formatLabel(counterEvidence.impact_on_decision)}
                  </span>
                </div>
                <p className="cs-stress-text">{counterEvidence.summary}</p>
                {counterEvidence.challenge_query && (
                  <div className="cs-challenge-query">
                    <span className="cs-challenge-label">Challenge query:</span>
                    <code>{counterEvidence.challenge_query}</code>
                  </div>
                )}
                <div className="cs-stress-metrics">
                  <span>
                    Executed: <strong>{counterEvidence.executed ? 'Yes' : 'No'}</strong>
                  </span>
                  <span>
                    Examined: <strong>{counterEvidence.evidence_examined_count}</strong>
                  </span>
                  <span>
                    New Passages: <strong>{counterEvidence.new_passages_retrieved_count}</strong>
                  </span>
                  <span>
                    Counter Found:{' '}
                    <strong>{counterEvidence.counter_evidence_found ? 'Yes' : 'No'}</strong>
                  </span>
                </div>

                {counterEvidence.discovered_passages.length > 0 && (
                  <div className="cs-discovered-list">
                    {counterEvidence.discovered_passages.map((p, idx) => (
                      <div key={`${p.chunk_id}-${idx}`} className="cs-discovered-item">
                        <div className="cs-discovered-head">
                          <span className="cs-claim-source">{p.source_name || p.source_id}</span>
                          {p.citation && <code className="cs-claim-citation">{p.citation}</code>}
                        </div>
                        <p className="cs-discovered-snippet">
                          {p.content.length > 220 ? `${p.content.slice(0, 220)}…` : p.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
