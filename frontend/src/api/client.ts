/**
 * EvidenRoute - Centralized Fetch API Client
 * Strict, typed HTTP client for all FastAPI intelligence and system endpoints.
 */

import type {
  AnalyzeQueryRequest,
  BaselineComparisonReport,
  ConflictDetectionResult,
  DetectConflictsRequest,
  EvaluateEvidenceRequest,
  EvaluateEvidenceResponse,
  HealthResponse,
  IngestionReport,
  IngestionStatusResponse,
  PlanRequest,
  PlanResponse,
  PruneContextRequest,
  PrunedContextResult,
  QueryAnalysisResult,
  RetrievalHealthResponse,
  RetrieveRequest,
  RetrieveResponse,
  SelectSourcesRequest,
  SelectSourcesResponse,
  SourceMetadata,
  StressTestSuiteReport,
  SystemHealthResponse,
} from '../types';

export const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

const INTELLIGENCE_PREFIX = '/api/intelligence';
const DEFAULT_TIMEOUT_MS = 15000;

export interface RequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

/**
 * Structured error thrown when a backend HTTP request fails or times out.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly endpoint: string;
  readonly detail: unknown;

  constructor(
    message: string,
    status: number,
    statusText: string,
    endpoint: string,
    detail?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.endpoint = endpoint;
    this.detail = detail;
  }
}

interface ValidationErrorItem {
  loc?: (string | number)[];
  msg?: string;
}

function formatErrorDetail(detail: unknown, fallback: string): string {
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item: ValidationErrorItem) => {
        if (!item || typeof item !== 'object') return String(item);
        const loc = Array.isArray(item.loc) ? item.loc.join('.') : '';
        const msg = item.msg ?? 'Validation error';
        return loc ? `${loc}: ${msg}` : msg;
      })
      .filter(Boolean);
    if (messages.length > 0) {
      return messages.join('; ');
    }
  }
  return fallback;
}

async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
  options: RequestOptions = {}
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const timer = globalThis.setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  const forwardAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener('abort', forwardAbort, { once: true });
    }
  }

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options.headers,
    };

    const init: RequestInit = {
      method,
      headers,
      signal: controller.signal,
    };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }

    const response = await fetch(url, init);
    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    let payload: unknown = null;
    if (response.status !== 204) {
      payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => null);
    }

    if (!response.ok) {
      const detail =
        payload && typeof payload === 'object' && 'detail' in payload
          ? (payload as { detail: unknown }).detail
          : payload;
      const fallback = `Request to ${method} ${path} failed (${response.status} ${response.statusText})`;
      const message = formatErrorDetail(detail, fallback);
      throw new ApiError(message, response.status, response.statusText, path, detail);
    }

    return payload as T;
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      const abortedByCaller = Boolean(options.signal?.aborted);
      const message = abortedByCaller
        ? `Request to ${method} ${path} was aborted.`
        : `Request to ${method} ${path} timed out after ${timeoutMs}ms.`;
      throw new ApiError(message, 0, 'ABORTED', path);
    }
    const message =
      err instanceof Error
        ? err.message
        : `Network error calling ${method} ${path}`;
    throw new ApiError(message, 0, 'NETWORK_ERROR', path, err);
  } finally {
    globalThis.clearTimeout(timer);
    if (options.signal) {
      options.signal.removeEventListener('abort', forwardAbort);
    }
  }
}

// ==============================================================
// SYSTEM HEALTH
// ==============================================================

export function getSystemHealth(options?: RequestOptions): Promise<SystemHealthResponse> {
  return request<SystemHealthResponse>('GET', '/api/health', undefined, options);
}

// ==============================================================
// PHASE 1: QUERY ANALYSIS, SOURCE SELECTION & PLANNING
// ==============================================================

export function analyzeQuery(
  payload: AnalyzeQueryRequest | string,
  options?: RequestOptions
): Promise<QueryAnalysisResult> {
  const body: AnalyzeQueryRequest =
    typeof payload === 'string' ? { question: payload } : payload;
  return request<QueryAnalysisResult>('POST', `${INTELLIGENCE_PREFIX}/analyze-query`, body, options);
}

export function selectSources(
  payload: SelectSourcesRequest,
  options?: RequestOptions
): Promise<SelectSourcesResponse> {
  return request<SelectSourcesResponse>('POST', `${INTELLIGENCE_PREFIX}/select-sources`, payload, options);
}

export function createSelectionPlan(
  payload: PlanRequest,
  options?: RequestOptions
): Promise<PlanResponse> {
  return request<PlanResponse>('POST', `${INTELLIGENCE_PREFIX}/plan`, payload, options);
}

export function getIntelligenceHealth(options?: RequestOptions): Promise<HealthResponse> {
  return request<HealthResponse>('GET', `${INTELLIGENCE_PREFIX}/health`, undefined, options);
}

export function listIntelligenceSources(options?: RequestOptions): Promise<SourceMetadata[]> {
  return request<SourceMetadata[]>('GET', `${INTELLIGENCE_PREFIX}/sources`, undefined, options);
}

// ==============================================================
// PHASE 2: INGESTION, RETRIEVAL & EVIDENCE SCORING
// ==============================================================

export function triggerIngestion(options?: RequestOptions): Promise<IngestionReport> {
  return request<IngestionReport>('POST', `${INTELLIGENCE_PREFIX}/ingest`, undefined, options);
}

export function getIngestionStatus(options?: RequestOptions): Promise<IngestionStatusResponse> {
  return request<IngestionStatusResponse>('GET', `${INTELLIGENCE_PREFIX}/ingestion-status`, undefined, options);
}

export function retrieveEvidence(
  payload: RetrieveRequest,
  options?: RequestOptions
): Promise<RetrieveResponse> {
  return request<RetrieveResponse>('POST', `${INTELLIGENCE_PREFIX}/retrieve`, payload, options);
}

export function getRetrievalHealth(options?: RequestOptions): Promise<RetrievalHealthResponse> {
  return request<RetrievalHealthResponse>('GET', `${INTELLIGENCE_PREFIX}/retrieval-health`, undefined, options);
}

// ==============================================================
// PHASE 3: CONFLICTS, SUFFICIENCY, PRUNING & READINESS
// ==============================================================

export function detectConflicts(
  payload: DetectConflictsRequest,
  options?: RequestOptions
): Promise<ConflictDetectionResult> {
  return request<ConflictDetectionResult>('POST', `${INTELLIGENCE_PREFIX}/detect-conflicts`, payload, options);
}

export function evaluateEvidence(
  payload: EvaluateEvidenceRequest,
  options?: RequestOptions
): Promise<EvaluateEvidenceResponse> {
  return request<EvaluateEvidenceResponse>('POST', `${INTELLIGENCE_PREFIX}/evaluate-evidence`, payload, options);
}

export function pruneContext(
  payload: PruneContextRequest,
  options?: RequestOptions
): Promise<PrunedContextResult> {
  return request<PrunedContextResult>('POST', `${INTELLIGENCE_PREFIX}/prune-context`, payload, options);
}

// ==============================================================
// STEP 4: STRESS TEST & BASELINE COMPARISON
// ==============================================================

export function runStressTest(options?: RequestOptions): Promise<StressTestSuiteReport> {
  return request<StressTestSuiteReport>(
    'POST',
    `${INTELLIGENCE_PREFIX}/stress-test`,
    undefined,
    { timeoutMs: 60000, ...options }
  );
}

export function getBaselineComparison(
  limit?: number,
  options?: RequestOptions
): Promise<BaselineComparisonReport> {
  const query = limit !== undefined ? `?limit=${encodeURIComponent(String(limit))}` : '';
  return request<BaselineComparisonReport>(
    'GET',
    `${INTELLIGENCE_PREFIX}/benchmark/baseline-comparison${query}`,
    undefined,
    { timeoutMs: 60000, ...options }
  );
}

export const evidenRouteApi = {
  baseUrl: API_BASE_URL,
  getSystemHealth,
  analyzeQuery,
  selectSources,
  createSelectionPlan,
  getIntelligenceHealth,
  listIntelligenceSources,
  triggerIngestion,
  getIngestionStatus,
  retrieveEvidence,
  getRetrievalHealth,
  detectConflicts,
  evaluateEvidence,
  pruneContext,
  runStressTest,
  getBaselineComparison,
};

export default evidenRouteApi;
