import { getJson, postJson, putJson, delJson } from './api';
import type { RoleContext } from './api';
import { defaultRoleContext } from './api';
import type {
  BatchClaimAuditRequest,
  BatchClaimAuditResponse,
  Claim,
  ComprehensiveAnalysisReport,
  MessageResponse,
  PaginatedResponse,
} from '../types/api';

export async function listClaims(
  params: { skip?: number; limit?: number } = {},
  roleContext: RoleContext = defaultRoleContext,
): Promise<PaginatedResponse<Claim>> {
  const query = new URLSearchParams();
  if (params.skip !== undefined) query.set('skip', String(params.skip));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  const qs = query.toString();
  return getJson<PaginatedResponse<Claim>>(`/claims${qs ? `?${qs}` : ''}`, roleContext);
}

export async function fetchClaim(
  claimId: number,
  roleContext: RoleContext = defaultRoleContext,
): Promise<Claim> {
  return getJson<Claim>(`/claims/${claimId}`, roleContext);
}

export async function updateClaim(
  claimId: number,
  body: unknown,
  roleContext: RoleContext = defaultRoleContext,
): Promise<Claim> {
  return putJson<Claim>(`/claims/${claimId}`, roleContext, body);
}

export async function deleteClaim(
  claimId: number,
  roleContext: RoleContext = defaultRoleContext,
): Promise<MessageResponse> {
  return delJson<MessageResponse>(`/claims/${claimId}`, roleContext);
}

export async function triggerClaimAnalysis(
  claimId: number,
  roleContext: RoleContext = defaultRoleContext,
): Promise<ComprehensiveAnalysisReport> {
  return postJson<ComprehensiveAnalysisReport>(`/claims/${claimId}/analyze`, roleContext);
}

export async function fetchLatestClaimAnalysis(
  claimId: number,
  roleContext: RoleContext = defaultRoleContext,
): Promise<ComprehensiveAnalysisReport> {
  return getJson<ComprehensiveAnalysisReport>(`/claims/${claimId}/analysis`, roleContext);
}

export async function batchAuditClaims(
  body: BatchClaimAuditRequest,
  roleContext: RoleContext = defaultRoleContext,
): Promise<BatchClaimAuditResponse> {
  return postJson<BatchClaimAuditResponse>('/claims/batch-audit', roleContext, body);
}
