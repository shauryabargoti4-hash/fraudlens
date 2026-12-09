import { useEffect, useState } from 'react';
import { fetchHealth, fetchSystemStatus } from '../services/system';
import { APIClientError, defaultRoleContext } from '../services/api';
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

  const fetchData = async () => {
    try {
      const result = await fetchSystemStatus(defaultRoleContext);
      setStatus(result);
      setError(null);
    } catch (err) {
      setError(err instanceof APIClientError ? err.message : 'Failed to reach backend');
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    if (!pollIntervalMs) return;
    const interval = setInterval(fetchData, pollIntervalMs);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollIntervalMs]);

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
  health: Awaited<ReturnType<typeof fetchHealth>> | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useHealthCheck(): UseHealthCheckResult {
  const [health, setHealth] = useState<UseHealthCheckResult['health']>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const result = await fetchHealth(defaultRoleContext);
      setHealth(result);
      setError(null);
    } catch (err) {
      setError(err instanceof APIClientError ? err.message : 'Failed to reach backend');
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { isOnline: health?.status === 'healthy', health, loading, error, refetch: fetchData };
}
