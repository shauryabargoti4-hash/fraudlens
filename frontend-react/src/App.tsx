import { useState } from 'react';

export function App() {
  const [ready] = useState(true);
  if (!ready) return null;
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 text-white">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">ClauseGuard</h1>
              <p className="text-xs text-slate-500">Explainable AI Insurance Intelligence</p>
            </div>
          </div>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
            Foundation &middot; Dashboard coming soon
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-semibold tracking-tight">React frontend foundation</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            The isolated ClauseGuard React application is wired up and running on port 3000. It talks to
            the existing FastAPI backend at <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">/api/v1</code>{' '}
            using the same contract and RBAC headers as the Streamlit dashboard. Dashboard views will be
            built on top of this foundation next.
          </p>
        </div>
      </main>
    </div>
  );
}

export default App;
