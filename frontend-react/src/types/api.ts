export type PolicyStatus = 'active' | 'expired' | 'terminated' | 'draft';

export type ClauseType =
  | 'exclusion'
  | 'sub_limit'
  | 'waiting_period'
  | 'deductible'
  | 'mandatory_document'
  | 'coverage_scope'
  | 'general_condition';

export type ClaimStatus = 'submitted' | 'under_review' | 'flagged' | 'approved' | 'rejected';

export type DocumentType =
  | 'claim_form'
  | 'medical_invoice'
  | 'discharge_summary'
  | 'repair_estimate'
  | 'photo_evidence'
  | 'police_report'
  | 'identity_proof'
  | 'policy_document'
  | 'other';

export type FindingType =
  | 'date_mismatch'
  | 'amount_inflation'
  | 'missing_document'
  | 'policy_violation'
  | 'clause_exclusion'
  | 'waiting_period_violation'
  | 'sub_limit_breach'
  | 'duplicate_billing'
  | 'loophole_exploit';

export type FindingSeverity = 'low' | 'medium' | 'high' | 'critical';

export type UserRole = 'AUDITOR' | 'SENIOR_ADJUDICATOR';

export type AdvisoryVerdict = 'TAKE' | 'REVIEW_REQUIRED' | 'DO_NOT_TAKE';

export interface ComponentStatus {
  name: string;
  status: 'healthy' | 'degraded' | 'unavailable' | string;
  details?: string | null;
}

export interface HealthCheckResponse {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  timestamp: string;
}

export interface SystemStatusResponse {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  database: ComponentStatus;
  storage: ComponentStatus;
  llm_provider: ComponentStatus;
  embedding_provider: ComponentStatus;
  ocr_engine: ComponentStatus;
  counts: Record<string, number>;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface MessageResponse {
  message: string;
  status: string;
  details?: Record<string, unknown> | null;
}

export interface PolicyClause {
  id: number;
  policy_id: number;
  clause_code: string;
  clause_type: ClauseType;
  title: string;
  clause_text: string;
  limit_amount?: number | null;
  waiting_period_days?: number | null;
  deductible_amount?: number | null;
  applicable_categories?: string | null;
  ambiguity_score: number;
  ambiguity_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Policy {
  id: number;
  policy_number: string;
  title: string;
  insurer_name: string;
  policyholder_name: string;
  policy_type: string;
  effective_date: string;
  expiration_date: string;
  premium_amount: number;
  max_coverage_limit: number;
  status: PolicyStatus;
  metadata_json?: Record<string, unknown> | null;
  document_path?: string | null;
  raw_text?: string | null;
  clauses: PolicyClause[];
  created_at: string;
  updated_at: string;
}

export interface ClaimDocument {
  id: number;
  claim_id: number;
  filename: string;
  file_path: string;
  file_hash: string;
  document_type: DocumentType;
  page_count: number;
  ocr_applied: boolean;
  extracted_text?: string | null;
  extracted_metadata?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface Claim {
  id: number;
  claim_number: string;
  policy_id: number;
  claimant_name: string;
  incident_date: string;
  filing_date: string;
  claimed_amount: number;
  approved_amount?: number | null;
  status: ClaimStatus;
  fraud_risk_score: number;
  summary?: string | null;
  fraud_indicators_summary?: string | null;
  documents: ClaimDocument[];
  created_at: string;
  updated_at: string;
}

export interface DocumentChunk {
  id: number;
  document_id: number;
  chunk_index: number;
  chunk_text: string;
  metadata_json?: Record<string, unknown> | null;
  created_at: string;
}

export interface DocumentChunkListResponse {
  document_id: number;
  chunks: DocumentChunk[];
  total_chunks: number;
}

export interface DocumentUploadResponse {
  document_id: number;
  filename: string;
  document_type: DocumentType;
  page_count: number;
  ocr_applied: boolean;
  total_chunks: number;
  vector_indexed: boolean;
}

export interface DocumentSearchRequest {
  query: string;
  top_k?: number;
  policy_id?: number;
  claim_id?: number;
  claim_document_id?: number;
  filename?: string;
  document_type?: DocumentType;
}

export interface DocumentSearchResult {
  chunk_id: number;
  document_id: number;
  filename: string;
  chunk_text: string;
  similarity_score: number;
}

export interface DocumentSearchResponse {
  query: string;
  results: DocumentSearchResult[];
  total_results: number;
}

export interface DocumentAskResponse {
  question: string;
  answer: string;
  sources: DocumentSearchResult[];
}

export interface BatchAuditRequest {
  claim_ids?: number[];
  policy_id?: number;
}

export interface BatchAuditResult {
  claim_id: number;
  success: boolean;
  report_id?: number;
  error?: string;
}

export interface BatchClaimAuditResponse {
  total_claims: number;
  successful_audits: number;
  failed_audits: number;
  results: BatchAuditResult[];
}

export interface ReportOverrideRequest {
  final_verdict: string;
  adjudicator_name: string;
  justification: string;
}

export interface ReportOverrideResponse {
  report_id: number;
  final_verdict: string;
  adjudicator_name: string;
  justification: string;
  message: string;
}

export interface AnalysisFinding {
  finding_type: FindingType;
  severity: FindingSeverity;
  title: string;
  description: string;
  evidence?: string | null;
  amount_impact?: number | null;
}

export interface ComprehensiveAnalysisReport {
  claim_id: number;
  report_id: number;
  generated_at: string;
  final_verdict: AdvisoryVerdict;
  confidence_score: number;
  fraud_risk_score: number;
  executive_summary: string;
  findings: AnalysisFinding[];
  calculation_breakdown?: Record<string, unknown> | null;
  clause_analysis?: Record<string, unknown> | null;
}

export interface ClaimAnalyzeResponse {
  status: string;
  message: string;
  report?: ComprehensiveAnalysisReport | null;
}
