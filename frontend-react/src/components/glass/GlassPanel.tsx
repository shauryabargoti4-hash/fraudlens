import type { ReactNode } from 'react';

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
}

export function GlassPanel({ children, className = '' }: GlassPanelProps) {
  return (
    <div
      className={`rounded-2xl border border-white/60 bg-white/60 shadow-[0_8px_32px_rgba(0,0,0,0.08)] backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

interface GlassButtonProps {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit';
}

export function GlassButton({
  children,
  onClick,
  active = false,
  disabled = false,
  className = '',
  type = 'button',
}: GlassButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl border px-5 py-2.5 text-sm font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
        active
          ? 'border-black/80 bg-black text-white shadow-[0_4px_16px_rgba(0,0,0,0.2)]'
          : 'border-white/70 bg-white/60 text-black shadow-[0_2px_12px_rgba(0,0,0,0.06)] backdrop-blur-xl hover:bg-white/85'
      } ${className}`}
    >
      {children}
    </button>
  );
}

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}

export function SectionHeading({ eyebrow, title, children }: SectionHeadingProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-500">{eyebrow}</p>
        )}
        <h2 className="mt-1 text-2xl font-semibold italic tracking-tight text-black md:text-3xl">{title}</h2>
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </div>
  );
}

interface StateMessageProps {
  title: string;
  message: string;
  tone?: 'neutral' | 'error' | 'success';
  action?: ReactNode;
}

export function StateMessage({ title, message, tone = 'neutral', action }: StateMessageProps) {
  const toneStyles = {
    neutral: 'border-neutral-200 bg-white/60 text-neutral-600',
    error: 'border-red-200 bg-red-50/80 text-red-800',
    success: 'border-emerald-200 bg-emerald-50/80 text-emerald-800',
  }[tone];

  return (
    <div className={`rounded-2xl border px-6 py-10 text-center backdrop-blur-xl ${toneStyles}`}>
      <p className="text-sm font-semibold uppercase tracking-[0.15em]">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed opacity-80">{message}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-black" />
      {label && <span className="text-sm text-neutral-500">{label}</span>}
    </div>
  );
}
