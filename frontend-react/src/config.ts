/// <reference types="vite/client" />

import type { UserRole } from './types/api';

export const API_BASE_URL =
  (import.meta.env.VITE_CLAUSEGUARD_API_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://127.0.0.1:8000/api/v1';

export const APP_NAME = 'ClauseGuard';
export const APP_VERSION = '0.1.0';

export const DEFAULT_ROLE: UserRole = 'AUDITOR';
export const DEFAULT_OPERATOR_NAME = 'Staff Claims Auditor';
