import { useState } from 'react';
import type { UserRole } from '../types/api';
import { defaultRoleContext, type RoleContext } from '../services/apiClient';

interface UseRoleContextResult {
  roleContext: RoleContext;
  setRole: (role: UserRole) => void;
  setOperatorName: (name: string) => void;
}

export function useRoleContext(): UseRoleContextResult {
  const [roleContext, setRoleContext] = useState<RoleContext>(defaultRoleContext);

  const setRole = (role: UserRole) => setRoleContext((prev) => ({ ...prev, role }));
  const setOperatorName = (operatorName: string) =>
    setRoleContext((prev) => ({ ...prev, operatorName }));

  return { roleContext, setRole, setOperatorName };
}
