export type PolicyStatus = 'active' | 'expired' | 'terminated' | 'draft';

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

export type AdvisoryVerdict = 'TAKE' | 'REVIEW_REQUIRED' | 'DO_NOT_TAKE';

export type UserRole = 'AUDITOR' | 'SENIOR_ADJUDICATOR';

export interface ComponentStatus {
  name: string;
  status: string;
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

export interface DocumentChunkResponse {
  id: number;
  chunk_index: number;
  clause_or_section_ref?: string | null;
  page_number: number;
  text: string;
  metadata_json: Record<string, unknown>;
  claim_document_id?: number | null;
  policy_id?: number | null;
  claim_id?: number | null;
  created_at: string;
}

export interface DocumentChunkListResponse {
  document_id?: number | null;
  policy_id?: number | null;
  claim_id?: number | null;
  total_chunks: number;
  chunks: DocumentChunkResponse[];
}

export interface DocumentUploadResponse {
  status: string;
  message: string;
  claim_document_id?: number | null;
  policy_id?: number | null;
  claim_id?: number | null;
  filename: string;
  file_path: string;
  file_hash: string;
  page_count: number;
  ocr_applied: boolean;
  total_chunks: number;
  indexed_in_vector_store: boolean;
  indexing_error?: string | null;
  chunks: DocumentChunkResponse[];
}

export interface DocumentSearchRequest {
  query: string;
  top_k?: number;
  policy_id?: number;
  claim_id?: number;
  claim_document_id?: number;
  filename?: string;
  document_type?: string;
}

export interface DocumentSearchResultItem {
  chunk_id: number;
  document_id?: number | null;
  filename?: string | null;
  text: string;
  policy_id?: number | null;
  claim_id?: number | null;
  document_type: string;
  clause_or_section_ref?: string | null;
  page_number: number;
  chunk_index: number;
  similarity_score?: number | null;
  distance?: number | null;
  metadata: Record<string, unknown>;
}

export interface DocumentSearchResponse {
  query: string;
  total_results: number;
  results: DocumentSearchResultItem[];
}

export interface DocumentAskRequest {
  question: string;
  top_k?: number;
  policy_id?: number;
  claim_id?: number;
  claim_document_id?: number;
  filename?: string;
  document_type?: string;
}

export interface AskCitation {
  chunk_id: number;
  document_id?: number | null;
  filename?: string | null;
  policy_id?: number | null;
  claim_id?: number | null;
  document_type?: string;
  clause_or_section_ref?: string | null;
  page_number: number;
  similarity_score?: number | null;
  text: string;
  highlight_terms: string[];
}

export interface DocumentAskResponse {
  question: string;
  grounded: boolean;
  answer: string;
  model_used?: string | null;
  fallback_used: boolean;
  citations: AskCitation[];
  sources: AskCitation[];
}

export interface BatchClaimAuditRequest {
  claim_ids?: number[] | null;
  policy_id?: number | null;
}

export interface BatchClaimItemResult {
  claim_id: number;
  claim_number?: string | null;
  status: string;
  verdict?: string | null;
  risk_score?: number | null;
  report_id?: number | null;
  error_message?: string | null;
}

export interface BatchClaimAuditResponse {
  total_claims: number;
  processed_count: number;
  successful_count: number;
  failed_count: number;
  verdict_counts: Record<string, number>;
  results: BatchClaimItemResult[];
}

export interface CalculationSummary {
  claimed_amount: number;
  total_billed_amount: number;
  room_sub_limit_applied?: number | null;
  room_charges_billed: number;
  room_excess_deduction: number;
  deductible_applied: number;
  exclusion_deduction: number;
  total_non_eligible_amount: number;
  net_eligible_amount: number;
  waiting_period_days_required: number;
  days_since_policy_inception: number;
  is_waiting_period_violated: boolean;
  is_exclusion_violated: boolean;
  calculation_steps: string[];
}

export interface DiscrepancyItem {
  finding_type: FindingType;
  severity: FindingSeverity;
  title: string;
  description: string;
  evidence_snippet?: string | null;
  policy_reference?: string | null;
  suggested_action?: string | null;
}

export interface PolicyLoopholeItem {
  clause_reference: string;
  loophole_type: string;
  description: string;
  potential_risk: string;
  suggested_remedy: string;
}

export interface ComprehensiveAnalysisReport {
  report_id?: number | null;
  claim_id: number;
  policy_id: number;
  claimant_name: string;
  policy_number: string;
  verdict: AdvisoryVerdict;
  recommendation: string;
  overall_risk_score: number;
  confidence_score: number;
  executive_summary: string;
  findings_count: number;
  top_reasons: string[];
  conditions_to_change_verdict: string[];
  missing_documents: string[];
  unresolved_issues: string[];
  approved_clause_refs: string[];
  calculations: CalculationSummary;
  fraud_signals: DiscrepancyItem[];
  policy_loopholes: PolicyLoopholeItem[];
  human_review_required: boolean;
  fallback_used: boolean;
  fallback_reason?: string | null;
  agent_trace: Record<string, unknown>;
}

export interface ReportOverrideRequest {
  final_verdict: AdvisoryVerdict;
  adjudicator_name: string;
  justification: string;
}

export interface ReportOverrideResponse {
  status: string;
  report_id: number;
  claim_id: number;
  original_verdict: string;
  final_verdict: string;
  adjudicator_name: string;
  justification: string;
  timestamp: string;
}
