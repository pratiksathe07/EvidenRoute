/**
 * EvidenRoute - Strict API Contract Type Definitions
 * Synced with backend/app/intelligence/models.py, backend/app/api/intelligence_routes.py,
 * and backend/app/main.py.
 *
 * NOTE: Uses string literal unions (no TS enums) for erasableSyntaxOnly compatibility.
 */

// ==============================================================
// SHARED ENUMS / LITERAL UNIONS
// ==============================================================

export type SourceType = 'documents' | 'conversations' | 'tickets';

export type IntentType =
  | 'technical_troubleshooting'
  | 'policy_lookup'
  | 'decision_discovery'
  | 'project_status'
  | 'bug_investigation'
  | 'general_information_lookup'
  | 'unclear_query';

export type InformationCategory =
  | 'technical'
  | 'organizational'
  | 'governance'
  | 'product'
  | 'operational'
  | 'general';

export type SelectionStatus = 'selected' | 'skipped';

export type RetrievalMode = 'lexical_only' | 'hybrid';

export type FreshnessStatus = 'fresh' | 'decayed' | 'stale' | 'unknown';

export type DirectnessLabel = 'direct' | 'supporting' | 'indirect' | 'tangential';

export type CorrectnessStatus =
  | 'cross_verified'
  | 'consistent'
  | 'unverified_single_source'
  | 'contradicted';

export type ConflictType =
  | 'direct_contradiction'
  | 'temporal_supersedence'
  | 'version_divergence'
  | 'status_progression'
  | 'contextual_difference';

export type ConflictSeverity = 'critical' | 'warning' | 'info';

export type RecommendedAction = 'answer' | 'retrieve_more' | 'clarify' | 'abstain';

export type SufficiencyStatus =
  | 'sufficient'
  | 'partially_sufficient'
  | 'insufficient'
  | 'conflicted';

export type ReadinessVerdict =
  | 'READY_TO_ANSWER'
  | 'NEEDS_CLARIFICATION'
  | 'NEEDS_ADDITIONAL_RETRIEVAL'
  | 'ABSTAIN_INSUFFICIENT_EVIDENCE';

export type PruningReason =
  | 'redundant_duplicate_sentence'
  | 'exceeded_context_budget_limit';

export type CounterEvidenceImpact =
  | 'confirmed_answer'
  | 'weakened_confidence'
  | 'overturned_answer'
  | 'none';

export type EvidenceReliabilityStatus =
  | 'high_reliability'
  | 'moderate_reliability'
  | 'unreliable'
  | 'contradicted'
  | 'insufficient';

// ==============================================================
// PHASE 1: QUERY ANALYSIS, SOURCE REGISTRY & SELECTION
// ==============================================================

export interface QueryAnalysisResult {
  intent: IntentType | string;
  confidence: number;
  keywords: string[];
  entities: string[];
  technical_terms: string[];
  information_category: InformationCategory | string;
  expected_information: string[];
  likely_source_types: (SourceType | string)[];
  analyzer_type: string;
  limitations_note?: string | null;
}

export interface SourceMetadata {
  source_id: string;
  source_name: string;
  source_type: SourceType | string;
  description: string;
  authority_level: number;
  supported_topics: string[];
  availability: boolean;
  metadata: Record<string, unknown>;
}

export interface SelectionConfig {
  relevance_weight: number;
  suitability_weight: number;
  authority_weight: number;
  historical_weight: number;
  availability_weight: number;
  selection_threshold: number;
  min_relevance_threshold: number;
}

export interface SourceScoreBreakdown {
  relevance_score: number;
  type_suitability_score: number;
  authority_score: number;
  historical_usefulness_score: number | null;
  availability_score: number;
  weights_applied: Record<string, number>;
  calculation_notes: string[];
}

export interface SourceRankResult {
  source_id: string;
  source_name: string;
  source_type: SourceType | string;
  relevance_score: number;
  type_suitability_score: number;
  authority_score: number;
  historical_usefulness_score: number | null;
  availability_score: number;
  final_score: number;
  selection_status: SelectionStatus;
  selection_reason: string;
  ranking_position: number;
  score_breakdown?: SourceScoreBreakdown | null;
}

export interface PipelineDecisionTrace {
  query: string;
  analysis: QueryAnalysisResult;
  available_sources_count: number;
  evaluated_sources_count: number;
  selected_sources_count: number;
  skipped_sources_count: number;
  ranked_sources: SourceRankResult[];
  execution_time_ms: number;
  config_used: SelectionConfig;
  notes: string[];
}

// Phase 1 Request / Response Models

export interface AnalyzeQueryRequest {
  question: string;
}

export interface SelectSourcesRequest {
  question: string;
  config?: SelectionConfig | null;
  sources?: SourceMetadata[] | null;
}

export interface SelectSourcesResponse {
  question: string;
  selected_sources_count: number;
  skipped_sources_count: number;
  ranked_sources: SourceRankResult[];
}

export interface PlanRequest {
  question: string;
  config?: SelectionConfig | null;
}

export interface PlanResponse {
  decision_trace: PipelineDecisionTrace;
}

export interface HealthResponse {
  status: string;
  query_analyzer: string;
  source_registry: string;
  source_selector: string;
  external_llm_integration: string;
  active_sources_count: number;
  environment: string;
}

export interface SystemHealthResponse {
  status: string;
  service: string;
  version: string;
  database: string;
}

// ==============================================================
// PHASE 2: CHUNKING, INGESTION, RETRIEVAL & EVIDENCE SCORING
// ==============================================================

export interface ChunkData {
  chunk_id: string;
  source_id: string;
  source_type: SourceType | string;
  record_id: string;
  title: string;
  content: string;
  created_at?: string | null;
  updated_at?: string | null;
  authority_level: number;
  original_file_path: string;
  chunk_index: number;
  metadata: Record<string, unknown>;
}

export interface IngestionReport {
  total_files_discovered: number;
  files_successfully_processed: number;
  files_skipped: number;
  total_records: number;
  total_chunks: number;
  errors: string[];
  warnings: string[];
  ingested_at: string;
}

export interface IngestionStatusResponse {
  status: 'ready' | 'empty' | string;
  total_chunks_indexed: number;
  last_report: IngestionReport | null;
}

export interface EvidenceScoringConfig {
  relevance_weight: number;
  authority_weight: number;
  freshness_weight: number;
  directness_weight: number;
  freshness_half_life_days: number;
}

export interface EvidenceScore {
  relevance_score: number;
  authority_score: number;
  freshness_score: number | null;
  freshness_status: FreshnessStatus | string;
  directness_score: number;
  directness_label: DirectnessLabel | string;
  final_evidence_score: number;
  scoring_explanation: string;
  weights_applied: Record<string, number>;
  correctness_score?: number | null;
  correctness_status?: CorrectnessStatus | string | null;
  correctness_explanation?: string | null;
}

export interface EvidencePassage {
  chunk_id: string;
  source_id: string;
  source_name: string;
  source_type: SourceType | string;
  record_id: string;
  title: string;
  content: string;
  authority_level: number;
  created_at?: string | null;
  original_file_path: string;
  chunk_index: number;
  retrieval_score: number;
  bm25_score: number;
  semantic_score: number | null;
  retrieval_mode: RetrievalMode | string;
  evidence_score: EvidenceScore;
  citation: string;
  ranking_position: number;
}

export interface RetrievalConfig {
  top_k: number;
  bm25_weight: number;
  semantic_weight: number;
  enable_semantic: boolean;
  evidence_config: EvidenceScoringConfig;
}

export interface IngestionHealthStatus {
  total_chunks_indexed: number;
  status: 'indexed' | 'pending_ingestion' | string;
}

export interface SemanticModelStatus {
  model_name: string;
  library_installed: boolean;
  is_available: boolean;
  is_enabled: boolean;
  mode: RetrievalMode | string;
  notes: string;
}

export interface RetrievalHealthResponse {
  status: string;
  ingestion_status: IngestionHealthStatus;
  bm25_status: string;
  semantic_model_status: SemanticModelStatus;
  active_retrieval_mode: RetrievalMode | string;
  evidence_scorer_status: string;
}

// ==============================================================
// PHASE 3: CONFLICT DETECTION, SUFFICIENCY & CONTEXT PRUNING
// ==============================================================

export interface ConflictingPassageRef {
  chunk_id: string;
  source_id: string;
  source_name: string;
  citation: string;
  statement: string;
  timestamp?: string | null;
}

export interface ConflictReport {
  conflict_id: string;
  conflict_type: ConflictType | string;
  topic: string;
  is_direct_contradiction: boolean;
  severity: ConflictSeverity | string;
  conflicting_passages: ConflictingPassageRef[];
  explanation: string;
  resolution_hint?: string | null;
}

export interface ConflictDetectionResult {
  total_passages_evaluated: number;
  conflicts_detected_count: number;
  direct_contradictions_count: number;
  conflicts: ConflictReport[];
  has_unresolved_contradictions: boolean;
}

/**
 * The 6 core sufficiency evaluation dimensions plus optional conflict penalty.
 * Matches backend/app/intelligence/sufficiency_evaluator.py.
 */
export interface SufficiencyDimensionScores {
  relevance: number;
  directness: number;
  coverage: number;
  authority: number;
  diversity: number;
  freshness: number;
  conflict_penalty?: number;
}

export interface EvidenceSufficiencyResult {
  is_sufficient: boolean;
  sufficiency_score: number;
  sufficiency_status: SufficiencyStatus | string;
  supporting_evidence: EvidencePassage[];
  missing_information: string[];
  conflicts_detected: ConflictReport[];
  explanation: string;
  recommended_action: RecommendedAction | string;
  dimension_scores: SufficiencyDimensionScores;
}

export interface PruningDetail {
  chunk_id: string;
  original_file_path: string;
  sentence: string;
  reason: PruningReason | string;
}

export interface PrunedContextResult {
  original_passages_count: number;
  retained_passages_count: number;
  original_sentence_count: number;
  retained_sentence_count: number;
  pruned_sentence_count: number;
  pruned_details: PruningDetail[];
  retained_evidence: EvidencePassage[];
  /** Number of conflict-shielded passages preserved from pruning. */
  conflict_passages_preserved_count: number;
  compression_ratio: number;
}

// ==============================================================
// STEP 4: COUNTER-EVIDENCE, RELIABILITY, READINESS & BENCHMARKS
// ==============================================================

export interface CounterEvidenceResult {
  executed: boolean;
  challenge_query?: string | null;
  counter_evidence_found: boolean;
  supporting_evidence_found: boolean;
  evidence_examined_count: number;
  new_passages_retrieved_count: number;
  budget_used_calls: number;
  budget_exhausted: boolean;
  impact_on_decision: CounterEvidenceImpact | string;
  summary: string;
  discovered_passages: EvidencePassage[];
}

export interface EvidenceReliabilityResult {
  status: EvidenceReliabilityStatus | string;
  reliability_score: number;
  supporting_evidence_count: number;
  contradictory_evidence_count: number;
  independent_sources_count: number;
  independent_source_ids: string[];
  missing_information: string[];
  confidence_limitations: string[];
  recommended_action: RecommendedAction | string;
  explanation: string;
}

export interface ConflictsSummary {
  total_detected: number;
  direct_contradictions: number;
  has_unresolved: boolean;
}

export interface SufficiencySummary {
  is_sufficient: boolean;
  score: number;
  status: SufficiencyStatus | string;
  missing_info_count: number;
}

export interface PruningSummary {
  original_sentences: number;
  retained_sentences: number;
  pruned_sentences: number;
  compression_ratio: number;
  conflicts_preserved: number;
}

/**
 * Matches backend/app/intelligence/answer_readiness.py.
 * Fields are optional because backend emits `{}` when reliability is omitted.
 */
export interface ReliabilitySummary {
  status?: EvidenceReliabilityStatus | string;
  score?: number;
  independent_sources_count?: number;
  independent_sources?: string[];
  limitations_count?: number;
}

export interface AnswerReadinessResult {
  is_ready_to_answer: boolean;
  readiness_verdict: ReadinessVerdict | string;
  recommended_action: RecommendedAction | string;
  confidence_score: number;
  primary_justification: string;
  conflicts_summary: ConflictsSummary;
  sufficiency_summary: SufficiencySummary;
  pruning_summary: PruningSummary;
  reliability_summary: ReliabilitySummary;
}

export interface RetrievalBudgetInfo {
  status: 'completed' | 'budget_preserved' | string;
  reason?: string;
  chunks_scanned?: number;
  top_k_limit: number;
  passages_returned?: number;
  total_candidates_scanned?: number;
  skipped_sources_filtered?: number;
  calls_consumed: number;
  candidates_consumed: number;
  tokens_consumed: number;
}

export interface RetrievalDecisionTrace {
  query: string;
  analysis: QueryAnalysisResult;
  selected_source_ids: string[];
  skipped_source_ids: string[];
  retrieval_mode: RetrievalMode | string;
  total_candidate_chunks_evaluated: number;
  retrieved_evidence_count: number;
  retrieved_evidence: EvidencePassage[];
  execution_time_ms: number;
  budget_info: RetrievalBudgetInfo;
  trace_stages: string[];
  // Phase 3 Enhancements
  conflicts: ConflictReport[];
  sufficiency?: EvidenceSufficiencyResult | null;
  pruned_context?: PrunedContextResult | null;
  answer_readiness?: AnswerReadinessResult | null;
  // Step 4 Additions
  counter_evidence?: CounterEvidenceResult | null;
  evidence_reliability?: EvidenceReliabilityResult | null;
  // Grounded Answer Synthesis
  synthesized_answer?: string | null;
  synthesis_mode?: 'gemini' | 'extractive_local' | 'abstained' | string;
  llm_tokens_used?: number;
}

// Phase 2 & 3 Request / Response Models

export interface RetrieveRequest {
  question: string;
  top_k?: number;
  selection_config?: SelectionConfig | null;
  retrieval_config?: RetrievalConfig | null;
  enable_stress_test?: boolean;
  max_budget_calls?: number | null;
  max_budget_candidates?: number | null;
}

export interface RetrieveResponse {
  query: string;
  query_analysis: QueryAnalysisResult;
  selected_sources: string[];
  skipped_sources: string[];
  retrieval_mode: RetrievalMode | string;
  retrieved_evidence: EvidencePassage[];
  decision_trace: RetrievalDecisionTrace;
  // Phase 3 Additions
  conflicts: ConflictReport[];
  sufficiency?: EvidenceSufficiencyResult | null;
  pruned_context?: PrunedContextResult | null;
  answer_readiness?: AnswerReadinessResult | null;
  // Step 4 Additions
  counter_evidence?: CounterEvidenceResult | null;
  evidence_reliability?: EvidenceReliabilityResult | null;
  // Grounded Answer Synthesis
  synthesized_answer?: string | null;
  synthesis_mode?: 'gemini' | 'extractive_local' | 'abstained' | string;
  llm_tokens_used?: number;
}

export interface DetectConflictsRequest {
  passages?: EvidencePassage[] | null;
  question?: string | null;
}

export interface EvaluateEvidenceRequest {
  question: string;
  passages?: EvidencePassage[] | null;
  top_k?: number;
}

export interface EvaluateEvidenceResponse {
  question: string;
  sufficiency: EvidenceSufficiencyResult;
  readiness: AnswerReadinessResult;
  conflicts: ConflictReport[];
  pruned_context: PrunedContextResult;
}

export interface PruneContextRequest {
  passages: EvidencePassage[];
  max_context_chars?: number | null;
  conflicts?: ConflictReport[] | null;
}

// Stress Test & Baseline Comparison Models

export interface StressTestScenarioResult {
  scenario_id: number;
  scenario_name: string;
  query: string;
  expected_behavior: string;
  actual_verdict: string;
  decision_outcome: string;
  reliability_status: EvidenceReliabilityStatus | string;
  conflicts_detected: number;
  counter_evidence_found: boolean;
  passed: boolean;
  details: Record<string, unknown>;
}

export interface StressTestSuiteReport {
  total_scenarios: number;
  passed_scenarios: number;
  failed_scenarios: number;
  pass_rate_pct: number;
  results: StressTestScenarioResult[];
  execution_time_ms: number;
}

export interface BaselineComparisonMetrics {
  mode: string;
  total_queries: number;
  average_precision: number;
  average_recall: number;
  average_relevance: number;
  source_selection_accuracy: number;
  contradiction_accuracy: number;
  sufficiency_accuracy: number;
  average_passages_retrieved: number;
  average_latency_ms: number;
  budget_calls_consumed: number;
  budget_tokens_consumed: number;
  irrelevant_evidence_reduction_pct: number;
}

export interface BaselineComparisonImprovements {
  precision_gain_pct: number;
  call_budget_reduction_pct: number;
  irrelevant_passages_filtered_pct: number;
  decision_accuracy_gain: number;
}

export interface BaselineComparisonReport {
  baseline_metrics: BaselineComparisonMetrics;
  evidenroute_metrics: BaselineComparisonMetrics;
  improvements: BaselineComparisonImprovements;
  evaluation_timestamp: string;
}
