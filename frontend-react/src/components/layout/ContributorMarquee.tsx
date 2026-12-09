const CONTRIBUTORS = [
  'SHAURYA BARGOTI',
  'ARYA MARATHE',
  'VEDANT POPLAITKAR',
  'RAMANAND BAGRI',
  'HETAL SHASTRI',
];

export function ContributorMarquee() {
  const sequence = [...CONTRIBUTORS, ...CONTRIBUTORS];

  return (
    <div
      className="group relative w-full overflow-hidden border-b border-black/5 bg-white/50 backdrop-blur-xl"
      aria-label="Project contributors"
    >
      <div className="marquee-track flex w-max items-center py-2.5 group-hover:[animation-play-state:paused]">
        {sequence.map((name, index) => (
          <span key={`${name}-${index}`} className="flex items-center whitespace-nowrap">
            <span className="px-6 text-[11px] font-semibold uppercase tracking-[0.25em] text-black">
              {name}
            </span>
            <span className="h-1 w-1 rounded-full bg-black/25" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
}
