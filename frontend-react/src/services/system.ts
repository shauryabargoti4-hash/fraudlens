import { getJson, postJson } from './api';
import type { HealthCheckResponse, MessageResponse, SystemStatusResponse } from '../types/api';
import type { RoleContext } from './api';
import { defaultRoleContext } from './api';

export async function fetchHealth(roleContext: RoleContext = defaultRoleContext): Promise<HealthCheckResponse> {
  return getJson<HealthCheckResponse>('/health', roleContext);
}

export async function fetchSystemStatus(
  roleContext: RoleContext = defaultRoleContext,
): Promise<SystemStatusResponse> {
  return getJson<SystemStatusResponse>('/system/status', roleContext);
}

export async function resetDemoState(roleContext: RoleContext = defaultRoleContext): Promise<MessageResponse> {
  return postJson<MessageResponse>('/system/reset-demo', roleContext);
}
