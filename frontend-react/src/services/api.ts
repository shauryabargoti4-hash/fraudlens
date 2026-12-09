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

  get detailText(): string | null {
    if (this.detail === null || this.detail === undefined) return null;
    if (typeof this.detail === 'string') return this.detail;
    return JSON.stringify(this.detail);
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

export function roleHeaders(roleContext: RoleContext): Record<string, string> {
  return {
    'X-User-Role': roleContext.role,
    'X-User-Name': roleContext.operatorName,
  };
}

function parseErrorDetail(raw: string): unknown {
  try {
    const body = JSON.parse(raw);
    if (body && typeof body === 'object' && 'detail' in body) {
      return (body as { detail: unknown }).detail;
    }
    return body;
  } catch {
    return raw;
  }
}

export async function requestJson<T>(
  path: string,
  init: RequestInit,
  roleContext: RoleContext,
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { ...roleHeaders(roleContext), ...(init.headers ?? {}) },
    });
  } catch (cause) {
    throw new APIClientError(
      `Connection to backend at ${url} failed: ${cause instanceof Error ? cause.message : 'unknown error'}`,
    );
  }
  if (!response.ok) {
    const raw = await response.text();
    throw new APIClientError(
      `${init.method ?? 'GET'} ${path} failed with HTTP ${response.status}`,
      response.status,
      parseErrorDetail(raw),
    );
  }
  return (await response.json()) as T;
}

export async function getJson<T>(path: string, roleContext: RoleContext): Promise<T> {
  return requestJson<T>(path, { method: 'GET' }, roleContext);
}

export async function postJson<T>(path: string, roleContext: RoleContext, body?: unknown): Promise<T> {
  return requestJson<T>(
    path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    roleContext,
  );
}

export async function putJson<T>(path: string, roleContext: RoleContext, body?: unknown): Promise<T> {
  return requestJson<T>(
    path,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    roleContext,
  );
}

export async function delJson<T>(path: string, roleContext: RoleContext): Promise<T> {
  return requestJson<T>(path, { method: 'DELETE' }, roleContext);
}

export async function getBlob(path: string, roleContext: RoleContext): Promise<Blob> {
  const url = `${API_BASE_URL}${path}`;
  let response: Response;
  try {
    response = await fetch(url, { headers: roleHeaders(roleContext) });
  } catch (cause) {
    throw new APIClientError(
      `Connection to backend at ${url} failed: ${cause instanceof Error ? cause.message : 'unknown error'}`,
    );
  }
  if (!response.ok) {
    const raw = await response.text();
    throw new APIClientError(`GET ${path} failed with HTTP ${response.status}`, response.status, parseErrorDetail(raw));
  }
  return response.blob();
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export interface UploadDocumentArgs {
  file: File;
  documentType: string;
  policyId?: number;
  claimId?: number;
}

export function uploadDocumentWithProgress(
  args: UploadDocumentArgs,
  roleContext: RoleContext,
  onProgress?: (percent: number) => void,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', args.file);
    formData.append('document_type', args.documentType);
    if (args.policyId !== undefined) formData.append('policy_id', String(args.policyId));
    if (args.claimId !== undefined) formData.append('claim_id', String(args.claimId));

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}/documents/upload`);
    Object.entries(roleHeaders(roleContext)).forEach(([key, value]) => xhr.setRequestHeader(key, value));

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new APIClientError('Upload succeeded but the response was not valid JSON.', xhr.status));
        }
      } else {
        reject(
          new APIClientError(
            `Document upload failed with HTTP ${xhr.status}`,
            xhr.status,
            parseErrorDetail(xhr.responseText),
          ),
        );
      }
    };
    xhr.onerror = () => reject(new APIClientError('Connection to the backend failed during upload.'));
    xhr.send(formData);
  });
}
