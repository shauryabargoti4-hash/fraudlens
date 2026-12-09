import type { ClaimStatus, DocumentType, UserRole } from './types/api';

export const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  (import.meta.env.VITE_CLAUSEGUARD_API_URL as string | undefined) ??
  'http://127.0.0.1:8000/api/v1'
).replace(/\/+$/, '');

export const APP_NAME = 'ClauseGuard';
export const APP_VERSION = '0.1.0';

export const DEFAULT_ROLE: UserRole = 'AUDITOR';
export const DEFAULT_OPERATOR_NAME = 'Staff Claims Auditor';

export const ALLOWED_UPLOAD_EXTENSIONS = ['pdf', 'txt', 'png', 'jpg', 'jpeg', 'tiff'];
export const MAX_UPLOAD_SIZE_MB = 25;

export const HIGH_RISK_THRESHOLD = 70;
export const MEDIUM_RISK_THRESHOLD = 40;

export const DOCUMENT_TYPE_OPTIONS: { value: DocumentType; label: string }[] = [
  { value: 'claim_form', label: 'Claim Form' },
  { value: 'medical_invoice', label: 'Medical Invoice' },
  { value: 'discharge_summary', label: 'Discharge Summary' },
  { value: 'repair_estimate', label: 'Repair Estimate' },
  { value: 'photo_evidence', label: 'Photo Evidence' },
  { value: 'police_report', label: 'Police Report' },
  { value: 'identity_proof', label: 'Identity Proof' },
  { value: 'policy_document', label: 'Policy Document' },
  { value: 'other', label: 'Other' },
];

export const CLAIM_STATUS_OPTIONS: { value: ClaimStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'flagged', label: 'Flagged' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];
