import { ArrowUpRight, FileText } from 'lucide-react';
import { GlassPanel } from '../glass/GlassPanel';
import type { Claim } from '../../types/api';

interface RecentActivityProps {
  claims: Claim[];
  onSelectClaim: (claimId: number) => void;
}

const STATUS_STYLES: Record<Claim['status'], string> = {
  submitted: 'bg-neutral-100 text-neutral-700 ring-neutral-200',
  under_review: 'bg-blue-50 text-blue-700 ring-blue-200',
  flagged: 'bg-amber-50 text-amber-700 ring-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-red-50 text-red-700 ring-red-200',
};

export function RecentActivity({ claims, onSelectClaim }: RecentActivityProps) {
  const recent = [...claims].sort((a, b) => b.id - a.id).slice(0, 6);

  return (
    <GlassPanel className="p-6 md:p-8">
      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">Recent Activity</p>
      <h3 className="mt-1 text-xl font-semibold italic tracking-tight">Latest claims under review</h3>
      {recent.length === 0 ? (
        <p className="mt-6 text-sm text-neutral-500">No claims recorded in the system yet.</p>
      ) : (
        <ul className="mt-6 divide-y divide-black/5">
          {recent.map((claim) => (
            <li key={claim.id}>
              <button
                type="button"
                onClick={() => onSelectClaim(claim.id)}
                className="group flex w-full items-center justify-between gap-4 py-4 text-left"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/5 bg-black/[0.04]">
                    <FileText size={17} strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-black">{claim.claim_number}</p>
                    <p className="truncate text-xs text-neutral-500">
                      {claim.claimant_name} &middot; filed {claim.filing_date}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-medium capitalize ring-1 ring-inset ${
                      STATUS_STYLES[claim.status]
                    }`}
                  >
                    {claim.status.replace('_', ' ')}
                  </span>
                  <ArrowUpRight
                    size={16}
                    className="text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </GlassPanel>
  );
}
