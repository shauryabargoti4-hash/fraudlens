import { useMemo } from 'react';
import { FileCheck2, ShieldX, ShieldCheck, Hourglass } from 'lucide-react';
import { GlassPanel } from '../glass/GlassPanel';
import type { Claim } from '../../types/api';
import { HIGH_RISK_THRESHOLD, MEDIUM_RISK_THRESHOLD } from '../../config';

interface OverviewMetricsProps {
  claims: Claim[];
}

function classifyRisk(score: number): 'low' | 'medium' | 'high' {
  if (score >= HIGH_RISK_THRESHOLD) return 'high';
  if (score >= MEDIUM_RISK_THRESHOLD) return 'medium';
  return 'low';
}

export function OverviewMetrics({ claims }: OverviewMetricsProps) {
  const metrics = useMemo(() => {
    const flagged = claims.filter((c) => c.status === 'flagged' || c.status === 'rejected');
    const pending = claims.filter((c) => c.status === 'submitted' || c.status === 'under_review');
    return {
      total: claims.length,
      flagged: flagged.length,
      clean: claims.length - flagged.length,
      pending: pending.length,
    };
  }, [claims]);

  const items = [
    { label: 'Total Claims Analysed', value: metrics.total, icon: FileCheck2 },
    { label: 'Flagged Claims', value: metrics.flagged, icon: ShieldX },
    { label: 'Clean Claims', value: metrics.clean, icon: ShieldCheck },
    { label: 'Pending Investigation', value: metrics.pending, icon: Hourglass },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <GlassPanel key={item.label} className="p-6">
            <div className="flex items-start justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/5 bg-black/[0.04]">
                <Icon size={18} strokeWidth={1.75} />
              </span>
              <span className="text-4xl font-semibold tracking-tight text-black">{item.value}</span>
            </div>
            <p className="mt-4 text-xs font-medium uppercase tracking-[0.15em] text-neutral-500">{item.label}</p>
          </GlassPanel>
        );
      })}
    </div>
  );
}

export function RiskDistribution({ claims }: OverviewMetricsProps) {
  const distribution = useMemo(() => {
    const buckets = { low: 0, medium: 0, high: 0 };
    claims.forEach((c) => {
      buckets[classifyRisk(c.fraud_risk_score)] += 1;
    });
    const total = claims.length || 1;
    return {
      buckets,
      total: claims.length,
      lowPct: Math.round((buckets.low / total) * 100),
      mediumPct: Math.round((buckets.medium / total) * 100),
      highPct: Math.round((buckets.high / total) * 100),
    };
  }, [claims]);

  const bars = [
    { label: 'Low Risk', count: distribution.buckets.low, pct: distribution.lowPct, barClass: 'bg-emerald-500' },
    { label: 'Medium Risk', count: distribution.buckets.medium, pct: distribution.mediumPct, barClass: 'bg-amber-500' },
    { label: 'High Risk', count: distribution.buckets.high, pct: distribution.highPct, barClass: 'bg-red-500' },
  ];

  return (
    <GlassPanel className="p-6 md:p-8">
      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">Risk Distribution</p>
      <h3 className="mt-1 text-xl font-semibold italic tracking-tight">Portfolio risk profile</h3>
      <div className="mt-6 space-y-5">
        {bars.map((bar) => (
          <div key={bar.label}>
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-black">{bar.label}</span>
              <span className="text-sm text-neutral-500">
                {bar.count} <span className="text-neutral-400">({bar.pct}%)</span>
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${bar.barClass}`}
                style={{ width: `${bar.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      {distribution.total === 0 && (
        <p className="mt-4 text-xs text-neutral-500">No claims loaded yet.</p>
      )}
    </GlassPanel>
  );
}
