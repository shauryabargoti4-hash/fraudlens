import { getJson, postJson, uploadDocumentWithProgress } from './api';
import type { RoleContext } from './api';
import { defaultRoleContext } from './api';
import type {
  DocumentAskRequest,
  DocumentAskResponse,
  DocumentChunkListResponse,
  DocumentSearchRequest,
  DocumentSearchResponse,
  DocumentUploadResponse,
} from '../types/api';

export async function uploadDocument(
  args: { file: File; documentType: string; policyId?: number; claimId?: number },
  roleContext: RoleContext = defaultRoleContext,
  onProgress?: (percent: number) => void,
): Promise<DocumentUploadResponse> {
  return uploadDocumentWithProgress(args, roleContext, onProgress) as Promise<DocumentUploadResponse>;
}

export async function searchDocuments(
  body: DocumentSearchRequest,
  roleContext: RoleContext = defaultRoleContext,
): Promise<DocumentSearchResponse> {
  return postJson<DocumentSearchResponse>('/documents/search', roleContext, body);
}

export async function askDocument(
  body: DocumentAskRequest,
  roleContext: RoleContext = defaultRoleContext,
): Promise<DocumentAskResponse> {
  return postJson<DocumentAskResponse>('/documents/ask', roleContext, body);
}

export async function fetchClaimDocumentChunks(
  documentId: number,
  roleContext: RoleContext = defaultRoleContext,
): Promise<DocumentChunkListResponse> {
  return getJson<DocumentChunkListResponse>(`/documents/${documentId}/chunks`, roleContext);
}

export async function fetchPolicyChunks(
  policyId: number,
  roleContext: RoleContext = defaultRoleContext,
): Promise<DocumentChunkListResponse> {
  return getJson<DocumentChunkListResponse>(`/documents/policy/${policyId}/chunks`, roleContext);
}

export async function fetchClaimChunks(
  claimId: number,
  roleContext: RoleContext = defaultRoleContext,
): Promise<DocumentChunkListResponse> {
  return getJson<DocumentChunkListResponse>(`/documents/claim/${claimId}/chunks`, roleContext);
}
