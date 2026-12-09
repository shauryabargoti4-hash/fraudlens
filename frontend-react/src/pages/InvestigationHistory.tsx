import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, RefreshCw, Search, ChevronRight } from 'lucide-react';
import { GlassPanel, GlassButton, SectionHeading, Spinner, StateMessage } from '../components/glass/GlassPanel';
import { listClaims, triggerClaimAnalysis, fetchLatestClaimAnalysis } from '../services/claims';
import { downloadClaimReportPdf } from '../services/reports';
import { APIClientError, defaultRoleContext } from '../services/api';
import { CLAIM_STATUS_OPTIONS, HIGH_RISK_THRESHOLD, MEDIUM_RISK_THRESHOLD } from '../config';
import type { Claim, ComprehensiveAnalysisReport } from '../types/api';

type RiskLevel = 'low' | 'medium' | 'high';

function riskLevel(score: number): RiskLevel {
  if (score >= HIGH_RISK_THRESHOLD) return 'high';
  if (score >= MEDIUM_RISK_THRESHOLD) return 'medium';
  return 'low';
}

const RISK_STYLES: Record<RiskLevel, string> = {
  low: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  medium: 'bg-amber-50 text-amber-700 ring-amber-200',
  high: 'bg-red-50 text-red-700 ring-red-200',
};

const STATUS_STYLES: Record<Claim['status'], string> = {
  submitted: 'bg-neutral-100 text-neutral-700 ring-neutral-200',
  under_review: 'bg-blue-50 text-blue-700 ring-blue-200',
  flagged: 'bg-amber-50 text-amber-700 ring-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-red-50 text-red-700 ring-red-200',
};

export function InvestigationHistory() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [selectedClaimId, setSelectedClaimId] = useState<number | null>(null);
  const [report, setReport] = useState<ComprehensiveAnalysisReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeMessage, setAnalyzeMessage] = useState<string | null>(null);

  const [downloading, setDownloading] = useState(false);
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);

  const loadClaims = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listClaims({ skip: 0, limit: 50 }, defaultRoleContext);
      setClaims(response.items);
    } catch (err) {
      setError(err instanceof APIClientError ? err.message : 'Failed to load claims.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClaims();
  }, []);

  const filtered = useMemo(() => {
    return claims
      .filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter))
      .filter((c) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return (
          c.claim_number.toLowerCase().includes(q) ||
          c.claimant_name.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.id - a.id);
  }, [claims, search, statusFilter]);

  const loadReport = async (claimId: number) => {
    setSelectedClaimId(claimId);
    setReport(null);
    setReportError(null);
    setAnalyzeMessage(null);
    setDownloadMessage(null);
    setReportLoading(true);
    try {
      const result = await fetchLatestClaimAnalysis(claimId, defaultRoleContext);
      setReport(result);
    } catch (err) {
      setReportError(
        err instanceof APIClientError
          ? err.statusCode === 404
            ? 'No analysis report exists for this claim yet. Run the analysis to generate one.'
            : err.message
          : 'Failed to load report.',
      );
    } finally {
      setReportLoading(false);
    }
  };

  const runAnalysis = async () => {
    if (!selectedClaimId) return;
    setAnalyzing(true);
    setAnalyzeMessage(null);
    setReportError(null);
    try {
      const result = await triggerClaimAnalysis(selectedClaimId, defaultRoleContext);
      setReport(result);
      setAnalyzeMessage('Analysis completed and report generated.');
    } catch (err) {
      setAnalyzeMessage(
        err instanceof APIClientError ? `Analysis failed: ${err.detailText ?? err.message}` : 'Analysis failed.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownload = async () => {
    if (!selectedClaimId) return;
    setDownloading(true);
    setDownloadMessage(null);
    try {
      await downloadClaimReportPdf(selectedClaimId, defaultRoleContext);
      setDownloadMessage('PDF report downloaded.');
    } catch (err) {
      setDownloadMessage(
        err instanceof APIClientError ? `Download failed: ${err.detailText ?? err.message}` : 'Download failed.',
      );
    } finally {
      setDownloading(false);
    }
  };

  const selectedClaim = claims.find((c) => c.id === selectedClaimId) ?? null;

  return (
    <div className="space-y-8">
      <section>
        <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-neutral-500">Audit Workspace</p>
        <h1 className="mt-2 text-4xl font-semibold italic tracking-tight text-black md:text-5xl">
          Investigation history.
        </h1>
      </section>

      <section className="space-y-4">
        <SectionHeading eyebrow="Claims" title="Investigations">
          <GlassButton onClick={loadClaims} className="flex items-center gap-2">
            <RefreshCw size={14} /> Refresh
          </GlassButton>
        </SectionHeading>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by claim number or claimant…"
              className="w-full rounded-xl border border-black/10 bg-white/80 px-10 py-2.5 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-black/10 bg-white/80 px-4 py-2.5 text-sm"
          >
            {CLAIM_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <Spinner label="Loading investigations..." />
        ) : error ? (
          <StateMessage
            tone="error"
            title="Could not load claims"
            message={error}
            action={<GlassButton onClick={loadClaims}>Retry</GlassButton>}
          />
        ) : filtered.length === 0 ? (
          <StateMessage title="No investigations" message="No claims match the current filters." />
        ) : (
          <GlassPanel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-black/5 text-[11px] uppercase tracking-[0.15em] text-neutral-500">
                    <th className="px-6 py-4 font-medium">Claim</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium">Risk</th>
                    <th className="px-6 py-4 font-medium">Filed</th>
                    <th className="px-6 py-4" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {filtered.map((claim) => (
                    <tr
                      key={claim.id}
                      className={`cursor-pointer transition-colors hover:bg-white/70 ${
                        selectedClaimId === claim.id ? 'bg-white/80' : ''
                      }`}
                      onClick={() => loadReport(claim.id)}
                    >
                      <td className="px-6 py-4">
                        <p className="font-semibold text-black">{claim.claim_number}</p>
                        <p className="text-xs text-neutral-500">{claim.claimant_name}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-medium capitalize ring-1 ring-inset ${
                            STATUS_STYLES[claim.status]
                          }`}
                        >
                          {claim.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-medium capitalize ring-1 ring-inset ${
                            RISK_STYLES[riskLevel(claim.fraud_risk_score)]
                          }`}
                        >
                          {riskLevel(claim.fraud_risk_score)} · {claim.fraud_risk_score.toFixed(0)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-neutral-600">{claim.filing_date}</td>
                      <td className="px-6 py-4 text-right">
                        <ChevronRight size={16} className="ml-auto text-neutral-400" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassPanel>
        )}
      </section>

      {selectedClaimId && (
        <section className="space-y-4">
          <SectionHeading
            eyebrow={selectedClaim ? selectedClaim.claim_number : `Claim #${selectedClaimId}`}
            title="Audit report"
          >
            <GlassButton
              onClick={runAnalysis}
              disabled={analyzing}
              active
              className="flex items-center gap-2"
            >
              {analyzing ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
              {analyzing ? 'Analysing…' : 'Run analysis'}
            </GlassButton>
            <GlassButton onClick={handleDownload} disabled={downloading} className="flex items-center gap-2">
              {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {downloading ? 'Preparing…' : 'Export PDF'}
            </GlassButton>
          </SectionHeading>

          {analyzeMessage && (
            <StateMessage
              tone={analyzeMessage.startsWith('Analysis completed') ? 'success' : 'error'}
              title={analyzeMessage.startsWith('Analysis completed') ? 'Success' : 'Notice'}
              message={analyzeMessage}
            />
          )}
          {downloadMessage && <StateMessage title="Export" message={downloadMessage} />}

          {reportLoading ? (
            <Spinner label="Loading report..." />
          ) : reportError ? (
            <StateMessage tone="error" title="No report available" message={reportError} />
          ) : report ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-1">
                <GlassPanel className="p-6">
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">Verdict</p>
                  <p className="mt-2 text-3xl font-semibold italic tracking-tight">
                    {report.verdict.replace(/_/g, ' ')}
                  </p>
                  <div className="mt-5 space-y-3">
                    <div>
                      <div className="flex justify-between text-sm">
                        <span className="text-neutral-600">Overall risk</span>
                        <span className="font-semibold">{report.overall_risk_score.toFixed(0)}/100</span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-black/[0.06]">
                        <div
                          className={`h-full rounded-full ${
                            riskLevel(report.overall_risk_score) === 'high'
                              ? 'bg-red-500'
                              : riskLevel(report.overall_risk_score) === 'medium'
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                          style={{ width: `${report.overall_risk_score}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Confidence</span>
                      <span className="font-semibold">{(report.confidence_score * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Findings</span>
                      <span className="font-semibold">{report.findings_count}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Human review</span>
                      <span className="font-semibold">{report.human_review_required ? 'Required' : 'Not required'}</span>
                    </div>
                  </div>
                </GlassPanel>

                <GlassPanel className="p-6">
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">Calculations</p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-neutral-600">Claimed</dt>
                      <dd className="font-semibold">${report.calculations.claimed_amount.toLocaleString()}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-neutral-600">Total billed</dt>
                      <dd className="font-semibold">${report.calculations.total_billed_amount.toLocaleString()}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-neutral-600">Deductions</dt>
                      <dd className="font-semibold text-red-600">
                        −${report.calculations.total_non_eligible_amount.toLocaleString()}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-black/5 pt-2">
                      <dt className="font-semibold">Net eligible</dt>
                      <dd className="font-semibold text-emerald-700">
                        ${report.calculations.net_eligible_amount.toLocaleString()}
                      </dd>
                    </div>
                  </dl>
                </GlassPanel>
              </div>

              <div className="space-y-6 lg:col-span-2">
                <GlassPanel className="p-6 md:p-8">
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">
                    Executive Summary
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-800">{report.executive_summary}</p>
                  {report.top_reasons.length > 0 && (
                    <>
                      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-neutral-500">Top reasons</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-700">
                        {report.top_reasons.map((reason, i) => (
                          <li key={i}>{reason}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </GlassPanel>

                {report.fraud_signals.length > 0 && (
                  <GlassPanel className="p-6 md:p-8">
                    <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">
                      Identified Findings
                    </p>
                    <ul className="mt-4 space-y-3">
                      {report.fraud_signals.map((signal, i) => (
                        <li key={i} className="rounded-xl border border-black/5 bg-white/70 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold">{signal.title}</p>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ring-1 ring-inset ${
                                RISK_STYLES[
                                  signal.severity === 'critical' || signal.severity === 'high'
                                    ? 'high'
                                    : signal.severity === 'medium'
                                      ? 'medium'
                                      : 'low'
                                ]
                              }`}
                            >
                              {signal.severity}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed text-neutral-700">{signal.description}</p>
                          {signal.policy_reference && (
                            <p className="mt-2 text-[11px] uppercase tracking-wider text-neutral-400">
                              Ref: {signal.policy_reference}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </GlassPanel>
                )}

                {report.policy_loopholes.length > 0 && (
                  <GlassPanel className="p-6 md:p-8">
                    <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">
                      Policy Loopholes
                    </p>
                    <ul className="mt-4 space-y-3">
                      {report.policy_loopholes.map((loophole, i) => (
                        <li key={i} className="rounded-xl border border-black/5 bg-white/70 p-4">
                          <p className="text-sm font-semibold">
                            {loophole.clause_reference} · {loophole.loophole_type}
                          </p>
                          <p className="mt-1.5 text-sm leading-relaxed text-neutral-700">{loophole.description}</p>
                          <p className="mt-2 text-xs text-neutral-500">
                            <span className="font-semibold">Risk:</span> {loophole.potential_risk}
                          </p>
                          <p className="mt-1 text-xs text-neutral-500">
                            <span className="font-semibold">Remedy:</span> {loophole.suggested_remedy}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </GlassPanel>
                )}

                {report.missing_documents.length > 0 && (
                  <GlassPanel className="p-6">
                    <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">
                      Missing Documents
                    </p>
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-neutral-700">
                      {report.missing_documents.map((doc, i) => (
                        <li key={i}>{doc}</li>
                      ))}
                    </ul>
                  </GlassPanel>
                )}

                {report.conditions_to_change_verdict.length > 0 && (
                  <GlassPanel className="p-6">
                    <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">
                      Conditions to Change Verdict
                    </p>
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-neutral-700">
                      {report.conditions_to_change_verdict.map((cond, i) => (
                        <li key={i}>{cond}</li>
                      ))}
                    </ul>
                  </GlassPanel>
                )}
              </div>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
