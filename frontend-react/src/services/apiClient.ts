import { API_BASE_URL, DEFAULT_OPERATOR_NAME, DEFAULT_ROLE } from '../config';
import type { UserRole } from '../types/api';

export class APIClientError extends Error {
  readonly statusCode?: number;
  readonly detail?: unknown;

  constructor(message: string, statusCode?: number, detail?: unknown) {
    super(message);
    this.name = 'APIClientError';
    this.statusCode = statusCode;
    this.detail = detail;
  }
}

export interface RoleContext {
  role: UserRole;
  operatorName: string;
}

export const defaultRoleContext: RoleContext = {
  role: DEFAULT_ROLE,
  operatorName: DEFAULT_OPERATOR_NAME,
};

function buildHeaders(roleContext: RoleContext): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'X-User-Role': roleContext.role,
    'X-User-Name': roleContext.operatorName,
  };
}

async function parseErrorDetail(response: Response): Promise<unknown> {
  try {
    const body = await response.json();
    if (body && typeof body === 'object' && 'detail' in body) {
      return (body as { detail: unknown }).detail;
    }
    return body;
  } catch {
    return response.text();
  }
}

async function request<T>(path: string, init: RequestInit, roleContext: RoleContext): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers: buildHeaders(roleContext) });
  } catch (cause) {
    throw new APIClientError(
      `Connection to backend at ${url} failed: ${cause instanceof Error ? cause.message : 'unknown error'}`,
    );
  }
  if (!response.ok) {
    const detail = await parseErrorDetail(response);
    throw new APIClientError(
      `${init.method ?? 'GET'} ${path} failed with HTTP ${response.status}`,
      response.status,
      detail,
    );
  }
  return (await response.json()) as T;
}

async function getBlob(path: string, roleContext: RoleContext): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}${path}`, { headers: buildHeaders(roleContext) });
  if (!response.ok) {
    const detail = await parseErrorDetail(response);
    throw new APIClientError(
      `GET ${path} failed with HTTP ${response.status}`,
      response.status,
      detail,
    );
  }
  return response.blob();
}

async function get<T>(path: string, roleContext: RoleContext): Promise<T> {
  return request<T>(path, { method: 'GET' }, roleContext);
}

async function post<T>(path: string, roleContext: RoleContext, body?: unknown): Promise<T> {
  return request<T>(
    path,
    { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) },
    roleContext,
  );
}

async function put<T>(path: string, roleContext: RoleContext, body?: unknown): Promise<T> {
  return request<T>(
    path,
    { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) },
    roleContext,
  );
}

async function del<T>(path: string, roleContext: RoleContext): Promise<T> {
  return request<T>(path, { method: 'DELETE' }, roleContext);
}

export interface UploadDocumentArgs {
  file: File;
  documentType: string;
  policyId?: number;
  claimId?: number;
}

export const apiClient = {
  buildFormDataUploadUrl: () => '/documents/upload',

  async uploadDocument(args: UploadDocumentArgs, roleContext: RoleContext = defaultRoleContext) {
    const url = `${API_BASE_URL}/documents/upload`;
    const formData = new FormData();
    formData.append('file', args.file);
    formData.append('document_type', args.documentType);
    if (args.policyId !== undefined) formData.append('policy_id', String(args.policyId));
    if (args.claimId !== undefined) formData.append('claim_id', String(args.claimId));

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        body: formData,
        headers: {
          'X-User-Role': roleContext.role,
          'X-User-Name': roleContext.operatorName,
        },
      });
    } catch (cause) {
      throw new APIClientError(
        `Connection to backend at ${url} failed: ${cause instanceof Error ? cause.message : 'unknown error'}`,
      );
    }
    if (!response.ok) {
      const detail = await parseErrorDetail(response);
      throw new APIClientError(`POST /documents/upload failed with HTTP ${response.status}`, response.status, detail);
    }
    return (await response.json()) as import('../types/api').DocumentUploadResponse;
  },

  async getHealth(roleContext: RoleContext = defaultRoleContext) {
    return get<import('../types/api').HealthCheckResponse>('/health', roleContext);
  },

  async getSystemStatus(roleContext: RoleContext = defaultRoleContext) {
    return get<import('../types/api').SystemStatusResponse>('/system/status', roleContext);
  },

  async resetDemoState(roleContext: RoleContext = defaultRoleContext) {
    return post<import('../types/api').MessageResponse>('/system/reset-demo', roleContext);
  },

  async listPolicies(params: { skip?: number; limit?: number } = {}, roleContext: RoleContext = defaultRoleContext) {
    const query = new URLSearchParams();
    if (params.skip !== undefined) query.set('skip', String(params.skip));
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    const qs = query.toString();
    return get<import('../types/api').PaginatedResponse<import('../types/api').Policy>>(
      `/policies${qs ? `?${qs}` : ''}`,
      roleContext,
    );
  },

  async getPolicy(policyId: number, roleContext: RoleContext = defaultRoleContext) {
    return get<import('../types/api').Policy>(`/policies/${policyId}`, roleContext);
  },

  async createPolicy(body: unknown, roleContext: RoleContext = defaultRoleContext) {
    return post<import('../types/api').Policy>('/policies', roleContext, body);
  },

  async updatePolicy(policyId: number, body: unknown, roleContext: RoleContext = defaultRoleContext) {
    return put<import('../types/api').Policy>(`/policies/${policyId}`, roleContext, body);
  },

  async deletePolicy(policyId: number, roleContext: RoleContext = defaultRoleContext) {
    return del<import('../types/api').MessageResponse>(`/policies/${policyId}`, roleContext);
  },

  async listClaims(params: { skip?: number; limit?: number } = {}, roleContext: RoleContext = defaultRoleContext) {
    const query = new URLSearchParams();
    if (params.skip !== undefined) query.set('skip', String(params.skip));
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    const qs = query.toString();
    return get<import('../types/api').PaginatedResponse<import('../types/api').Claim>>(
      `/claims${qs ? `?${qs}` : ''}`,
      roleContext,
    );
  },

  async getClaim(claimId: number, roleContext: RoleContext = defaultRoleContext) {
    return get<import('../types/api').Claim>(`/claims/${claimId}`, roleContext);
  },

  async createClaim(body: unknown, roleContext: RoleContext = defaultRoleContext) {
    return post<import('../types/api').Claim>('/claims', roleContext, body);
  },

  async updateClaim(claimId: number, body: unknown, roleContext: RoleContext = defaultRoleContext) {
    return put<import('../types/api').Claim>(`/claims/${claimId}`, roleContext, body);
  },

  async deleteClaim(claimId: number, roleContext: RoleContext = defaultRoleContext) {
    return del<import('../types/api').MessageResponse>(`/claims/${claimId}`, roleContext);
  },

  async triggerClaimAnalysis(claimId: number, roleContext: RoleContext = defaultRoleContext) {
    return post<import('../types/api').ComprehensiveAnalysisReport>(
      `/claims/${claimId}/analyze`,
      roleContext,
    );
  },

  async getLatestClaimAnalysis(claimId: number, roleContext: RoleContext = defaultRoleContext) {
    return get<import('../types/api').ComprehensiveAnalysisReport>(
      `/claims/${claimId}/analysis`,
      roleContext,
    );
  },

  async batchAuditClaims(body: import('../types/api').BatchAuditRequest, roleContext: RoleContext = defaultRoleContext) {
    return post<import('../types/api').BatchClaimAuditResponse>('/claims/batch-audit', roleContext, body);
  },

  async searchDocuments(body: import('../types/api').DocumentSearchRequest, roleContext: RoleContext = defaultRoleContext) {
    return post<import('../types/api').DocumentSearchResponse>('/documents/search', roleContext, body);
  },

  async askDocument(body: import('../types/api').DocumentSearchRequest, roleContext: RoleContext = defaultRoleContext) {
    return post<import('../types/api').DocumentAskResponse>('/documents/ask', roleContext, body);
  },

  async getClaimDocumentChunks(documentId: number, roleContext: RoleContext = defaultRoleContext) {
    return get<import('../types/api').DocumentChunkListResponse>(
      `/documents/${documentId}/chunks`,
      roleContext,
    );
  },

  async exportReportPdf(reportId: number, roleContext: RoleContext = defaultRoleContext) {
    return getBlob(`/reports/${reportId}/export/pdf`, roleContext);
  },

  async exportClaimReportPdf(claimId: number, roleContext: RoleContext = defaultRoleContext) {
    return getBlob(`/reports/claim/${claimId}/export/pdf`, roleContext);
  },

  async overrideReportVerdict(
    reportId: number,
    body: import('../types/api').ReportOverrideRequest,
    roleContext: RoleContext = defaultRoleContext,
  ) {
    return post<import('../types/api').ReportOverrideResponse>(`/reports/${reportId}/override`, roleContext, body);
  },
};
