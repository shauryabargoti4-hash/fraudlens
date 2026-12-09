import { useEffect, useState } from 'react';
import { RefreshCw, Upload, PlayCircle, History } from 'lucide-react';
import { GlassPanel, GlassButton, SectionHeading, Spinner, StateMessage } from '../components/glass/GlassPanel';
import { RiskDistribution } from '../components/dashboard/OverviewMetrics';
import { RecentActivity } from '../components/dashboard/RecentActivity';
import { useSystemStatus } from '../hooks/useSystemStatus';
import { listClaims } from '../services/claims';
import { APIClientError, defaultRoleContext } from '../services/api';
import type { Claim, SystemStatusResponse } from '../types/api';
import type { ScreenKey } from '../components/navigation/GlassNavigation';

interface OverviewProps {
  onNavigate: (screen: ScreenKey) => void;
}

export function Overview({ onNavigate }: OverviewProps) {
  const { status: systemStatus, loading: statusLoading, error: statusError, refetch } = useSystemStatus();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [claimsLoading, setClaimsLoading] = useState(true);
  const [claimsError, setClaimsError] = useState<string | null>(null);

  const loadClaims = async () => {
    setClaimsLoading(true);
    setClaimsError(null);
    try {
      const response = await listClaims({ skip: 0, limit: 50 }, defaultRoleContext);
      setClaims(response.items);
    } catch (err) {
      setClaimsError(err instanceof APIClientError ? err.message : 'Failed to load claims.');
    } finally {
      setClaimsLoading(false);
    }
  };

  useEffect(() => {
    loadClaims();
  }, []);

  const counts: Record<string, number> = systemStatus?.counts ?? {};

  return (
    <div className="space-y-8">
      <section>
        <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-neutral-500">
          ClauseGuard &middot; Auditor Workspace
        </p>
        <h1 className="mt-2 text-4xl font-semibold italic tracking-tight text-black md:text-6xl">
          Clarity beyond the claim.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-600">
          An intelligent platform for uncovering insurance fraud, analysing policy contradictions and
          identifying hidden loopholes.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeading eyebrow="Live Metrics" title="Key metrics">
          <GlassButton onClick={refetch} className="flex items-center gap-2">
            <RefreshCw size={14} /> Refresh
          </GlassButton>
        </SectionHeading>
        {statusLoading && !systemStatus ? (
          <Spinner label="Loading system status..." />
        ) : statusError && !systemStatus ? (
          <StateMessage
            tone="error"
            title="Backend unavailable"
            message={statusError}
            action={
              <GlassButton onClick={refetch} className="flex items-center gap-2">
                <RefreshCw size={14} /> Retry
              </GlassButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Claims Analysed', value: counts.claims ?? 0 },
              { label: 'Flagged Claims', value: counts.flagged_findings ?? 0 },
              { label: 'Clean Claims', value: Math.max((counts.claims ?? 0) - (counts.flagged_findings ?? 0), 0) },
              { label: 'Pending Investigation', value: counts.pending_claims ?? 0 },
            ].map((item) => (
              <GlassPanel key={item.label} className="p-6">
                <span className="text-4xl font-semibold tracking-tight text-black">{item.value}</span>
                <p className="mt-4 text-xs font-medium uppercase tracking-[0.15em] text-neutral-500">{item.label}</p>
              </GlassPanel>
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <RiskDistribution claims={claims} />
        </div>
        <div className="lg:col-span-3">
          {claimsLoading ? (
            <GlassPanel className="p-6 md:p-8">
              <Spinner label="Loading recent claims..." />
            </GlassPanel>
          ) : claimsError ? (
            <StateMessage
              tone="error"
              title="Could not load claims"
              message={claimsError}
              action={<GlassButton onClick={loadClaims}>Retry</GlassButton>}
            />
          ) : (
            <RecentActivity claims={claims} onSelectClaim={() => onNavigate('investigation-history')} />
          )}
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeading eyebrow="Shortcuts" title="Quick actions" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <GlassButton className="flex items-center justify-center gap-2 py-4" onClick={() => onNavigate('document-analysis')}>
            <Upload size={16} /> Upload a document
          </GlassButton>
          <GlassButton
            className="flex items-center justify-center gap-2 py-4"
            onClick={async () => {
              try {
                const first = claims[0];
                if (first) onNavigate('investigation-history');
              } catch {
                onNavigate('investigation-history');
              }
            }}
          >
            <PlayCircle size={16} /> Start claim analysis
          </GlassButton>
          <GlassButton className="flex items-center justify-center gap-2 py-4" onClick={() => onNavigate('investigation-history')}>
            <History size={16} /> View investigation history
          </GlassButton>
        </div>
      </section>

      {systemStatus && (
        <GlassPanel className="p-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">
            System Health
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: 'Database', comp: systemStatus.database },
              { label: 'Storage', comp: systemStatus.storage },
              { label: 'LLM', comp: systemStatus.llm_provider },
              { label: 'Embeddings', comp: systemStatus.embedding_provider },
              { label: 'OCR Engine', comp: systemStatus.ocr_engine },
            ].map(({ label, comp }) => (
              <div key={label} className="rounded-xl border border-black/5 bg-white/70 p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">{label}</p>
                <p className="mt-1 flex items-center gap-2 text-sm font-semibold capitalize">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      comp.status === 'healthy'
                        ? 'bg-emerald-500'
                        : comp.status === 'degraded'
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                    }`}
                  />
                  {comp.status}
                </p>
              </div>
            ))}
          </div>
        </GlassPanel>
      )}
    </div>
  );
}

export type { SystemStatusResponse };
