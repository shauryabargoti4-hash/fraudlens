import { getBlob, postJson } from './api';
import type { RoleContext } from './api';
import { defaultRoleContext } from './api';
import { triggerBlobDownload } from './api';
import type { ReportOverrideRequest, ReportOverrideResponse } from '../types/api';

export async function downloadClaimReportPdf(
  claimId: number,
  roleContext: RoleContext = defaultRoleContext,
): Promise<void> {
  const blob = await getBlob(`/reports/claim/${claimId}/export/pdf`, roleContext);
  triggerBlobDownload(blob, `clauseguard-audit-report-claim-${claimId}.pdf`);
}

export async function downloadReportPdf(
  reportId: number,
  roleContext: RoleContext = defaultRoleContext,
): Promise<void> {
  const blob = await getBlob(`/reports/${reportId}/export/pdf`, roleContext);
  triggerBlobDownload(blob, `clauseguard-audit-report-${reportId}.pdf`);
}

export async function overrideReportVerdict(
  reportId: number,
  body: ReportOverrideRequest,
  roleContext: RoleContext = defaultRoleContext,
): Promise<ReportOverrideResponse> {
  return postJson<ReportOverrideResponse>(`/reports/${reportId}/override`, roleContext, body);
}
