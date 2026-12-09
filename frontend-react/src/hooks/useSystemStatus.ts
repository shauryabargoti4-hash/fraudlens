import { useEffect, useState } from 'react';
import { useCallback } from 'react';
import { APIClientError, apiClient, defaultRoleContext, type RoleContext } from '../services/apiClient';
import type { SystemStatusResponse } from '../types/api';

interface UseSystemStatusResult {
  status: SystemStatusResponse | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  isBackendOnline: boolean;
}

export function useSystemStatus(pollIntervalMs?: number): UseSystemStatusResult {
  const [status, setStatus] = useState<SystemStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const result = await apiClient.getSystemStatus();
      setStatus(result);
      setError(null);
    } catch (err) {
      setError(err instanceof APIClientError ? err.message : 'Failed to reach backend');
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    if (!pollIntervalMs) return;
    const interval = setInterval(fetchData, pollIntervalMs);
    return () => clearInterval(interval);
  }, [fetchData, pollIntervalMs]);

  return {
    status,
    loading,
    error,
    refetch: fetchData,
    isBackendOnline: error === null && status !== null,
  };
}

export interface UseHealthCheckResult {
  isOnline: boolean;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useHealthCheck(): UseHealthCheckResult {
  const [isOnline, setIsOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const health = await apiClient.getHealth(defaultRoleContext as RoleContext);
      setIsOnline(health.status === 'healthy');
      setError(null);
    } catch (err) {
      setIsOnline(false);
      setError(err instanceof APIClientError ? err.message : 'Failed to reach backend');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { isOnline, loading, error, refetch: fetchData };
}
