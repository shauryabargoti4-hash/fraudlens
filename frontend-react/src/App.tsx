import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ContributorMarquee } from './components/layout/ContributorMarquee';
import { GlassNavigation, type ScreenKey } from './components/navigation/GlassNavigation';
import { Overview } from './pages/Overview';
import { DocumentAnalysis } from './pages/DocumentAnalysis';
import { InvestigationHistory } from './pages/InvestigationHistory';

function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('overview');

  return (
    <div className="relative min-h-screen bg-neutral-50 text-black">
      {/* Ambient background orbs — behind everything, never blurred over content */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-neutral-200/50 blur-3xl" />
        <div className="absolute bottom-0 right-1/5 h-80 w-80 rounded-full bg-neutral-300/40 blur-3xl" />
      </div>

      <ContributorMarquee />

      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 md:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/70 bg-white/60 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur-xl">
            <ShieldCheck size={20} strokeWidth={1.75} />
          </span>
          <div>
            <p className="text-base font-semibold italic leading-tight tracking-tight">ClauseGuard</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
              Insurance Intelligence
            </p>
          </div>
        </div>
        <p className="hidden text-xs text-neutral-400 md:block">Explainable AI · Fraud &amp; Loophole Detection</p>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-16 md:px-8">
        <GlassNavigation activeScreen={activeScreen} onScreenChange={setActiveScreen} />
      </div>

      <main className="mx-auto max-w-7xl px-6 pb-20 md:px-8">
        {activeScreen === 'overview' && <Overview onNavigate={setActiveScreen} />}
        {activeScreen === 'document-analysis' && <DocumentAnalysis />}
        {activeScreen === 'investigation-history' && <InvestigationHistory />}
      </main>

      <footer className="border-t border-black/5 py-6">
        <p className="text-center text-[11px] uppercase tracking-[0.2em] text-neutral-400">
          ClauseGuard · Foundation build
        </p>
      </footer>
    </div>
  );
}

export default App;
