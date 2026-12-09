import {
  LayoutDashboard,
  FileSearch,
  ShieldAlert,
  ScrollText,
  History,
} from 'lucide-react';

export type ScreenKey =
  | 'overview'
  | 'document-analysis'
  | 'fraud-detection'
  | 'policy-intelligence'
  | 'investigation-history';

export interface NavItem {
  key: ScreenKey;
  number: string;
  label: string;
  icon: typeof LayoutDashboard;
  available: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'overview', number: '01', label: 'Overview', icon: LayoutDashboard, available: true },
  { key: 'document-analysis', number: '02', label: 'Document Analysis', icon: FileSearch, available: true },
  { key: 'fraud-detection', number: '03', label: 'Fraud Detection', icon: ShieldAlert, available: false },
  { key: 'policy-intelligence', number: '04', label: 'Policy Intelligence', icon: ScrollText, available: false },
  { key: 'investigation-history', number: '05', label: 'Investigation History', icon: History, available: true },
];

interface GlassNavigationProps {
  activeScreen: ScreenKey;
  onScreenChange: (screen: ScreenKey) => void;
}

export function GlassNavigation({ activeScreen, onScreenChange }: GlassNavigationProps) {
  return (
    <nav aria-label="Primary" className="w-full">
      <ul className="flex gap-4 overflow-x-auto pb-2 md:justify-center md:overflow-visible">
        {NAV_ITEMS.map((item) => {
          const isActive = activeScreen === item.key;
          const Icon = item.icon;
          return (
            <li key={item.key} className="shrink-0">
              <button
                type="button"
                disabled={!item.available}
                onClick={() => item.available && onScreenChange(item.key)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex h-24 w-40 flex-col items-center justify-center gap-1.5 rounded-2xl border transition-all duration-200 ${
                  item.available ? 'cursor-pointer' : 'cursor-not-allowed opacity-40'
                } ${
                  isActive
                    ? 'border-black bg-black text-white shadow-[0_8px_28px_rgba(0,0,0,0.25)]'
                    : 'border-white/70 bg-white/55 text-black shadow-[0_4px_20px_rgba(0,0,0,0.08)] backdrop-blur-2xl hover:bg-white/85'
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    isActive ? 'bg-white/15' : 'bg-black/5'
                  }`}
                >
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <span className="text-[10px] font-medium tracking-[0.2em] opacity-60">{item.number}</span>
                <span className="px-2 text-center text-xs font-semibold leading-tight">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
