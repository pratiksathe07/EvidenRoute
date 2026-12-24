import React from 'react';
import { Link } from 'react-router-dom';
import {
  Filter,
  Scissors,
  Gauge,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { WorkspaceExecutionResult } from '../../types/queryWorkspace';
import './ExecutionSummaryBar.css';

interface ExecutionSummaryBarProps {
  execution: WorkspaceExecutionResult;
}

export const ExecutionSummaryBar: React.FC<ExecutionSummaryBarProps> = ({ execution }) => {
  const { budgetStatus, rawRetrieveResponse, sufficiency, prunedContext, conflicts } = execution;

  const selectedCount = rawRetrieveResponse?.selected_sources?.length ?? 0;
  const skippedCount = rawRetrieveResponse?.skipped_sources?.length ?? 0;
  const totalSources = selectedCount + skippedCount;
  const budgetPreservedPct =
    totalSources > 0 ? Math.round((skippedCount / totalSources) * 100) : 0;

  const hasPruning = Boolean(prunedContext && prunedContext.original_sentence_count > 0);
  const prunedPct = hasPruning
    ? Math.max(0, Math.round((1 - (prunedContext?.compression_ratio ?? 1)) * 100))
    : 0;
  const tokensUsed = budgetStatus.tokensConsumed;
  const compressionDisplay = hasPruning
    ? `${prunedPct}% pruned`
    : `${tokensUsed.toLocaleString()} tok`;
  const compressionSub = hasPruning
    ? `${prunedContext?.pruned_sentence_count ?? 0} sent · ${tokensUsed.toLocaleString()} tok`
    : `of ${budgetStatus.tokensMax.toLocaleString()} budget`;

  const sufficiencyPct =
    sufficiency !== undefined
      ? `${Math.round(sufficiency.sufficiency_score * 100)}%`
      : '—';
  const sufficiencySub =
    sufficiency?.sufficiency_status?.replace(/_/g, ' ') || 'not evaluated';

  const conflictCount = conflicts.length;
  const directContradictions = conflicts.filter((c) => c.is_direct_contradiction).length;

  return (
    <div className="kpi-strip" role="region" aria-label="Active query metrics">
      {/* 1. Sources Skipped */}
      <div className="kpi-cell">
        <div className="kpi-icon kpi-icon-teal">
          <Filter size={15} />
        </div>
        <div className="kpi-body">
          <span className="kpi-label">Sources Skipped</span>
          <span className="kpi-value">
            {totalSources > 0 ? `${skippedCount} / ${totalSources}` : '0'}
          </span>
          <span className="kpi-sub">
            {totalSources > 0 ? `${budgetPreservedPct}% filtered out` : `${selectedCount} queried`}
          </span>
        </div>
      </div>

      {/* 2. Compression / Tokens Saved */}
      <div className="kpi-cell">
        <div className="kpi-icon kpi-icon-navy">
          <Scissors size={15} />
        </div>
        <div className="kpi-body">
          <span className="kpi-label">Compression / Tokens</span>
          <span className="kpi-value">{compressionDisplay}</span>
          <span className="kpi-sub">{compressionSub}</span>
        </div>
      </div>

      {/* 3. Sufficiency % */}
      <div className="kpi-cell">
        <div
          className={`kpi-icon ${
            sufficiency && sufficiency.sufficiency_score >= 0.7
              ? 'kpi-icon-success'
              : sufficiency && sufficiency.sufficiency_score >= 0.4
              ? 'kpi-icon-warning'
              : 'kpi-icon-muted'
          }`}
        >
          <Gauge size={15} />
        </div>
        <div className="kpi-body">
          <span className="kpi-label">Sufficiency</span>
          <span className="kpi-value">{sufficiencyPct}</span>
          <span className="kpi-sub kpi-capitalize">{sufficiencySub}</span>
        </div>
      </div>

      {/* 4. Conflicts Flagged */}
      <div className="kpi-cell">
        <div
          className={`kpi-icon ${
            directContradictions > 0
              ? 'kpi-icon-error'
              : conflictCount > 0
              ? 'kpi-icon-warning'
              : 'kpi-icon-success'
          }`}
        >
          <AlertTriangle size={15} />
        </div>
        <div className="kpi-body">
          <span className="kpi-label">Conflicts Flagged</span>
          <span className="kpi-value">{conflictCount}</span>
          <span className="kpi-sub">
            {conflictCount === 0
              ? 'None detected'
              : directContradictions > 0
              ? `${directContradictions} direct contradiction${directContradictions > 1 ? 's' : ''}`
              : 'Temporal / version'}
          </span>
        </div>
      </div>

      {/* Meta & Studio Link */}
      <div className="kpi-meta-actions">
        <span className="kpi-meta-latency">{execution.executionTimeMs} ms</span>
        <Link
          to="/resource-ranking"
          className="kpi-ranking-link"
          title="Inspect source ranking and budget breakdown"
        >
          <span>Ranking</span>
          <ExternalLink size={12} />
        </Link>
      </div>
    </div>
  );
};
