import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const MobileSubViewHeader: React.FC<Props> = ({ title, subtitle, action }) => {
  const { setCurrentView } = useAppStore();

  return (
    <div className="flex md:hidden items-center justify-between px-3.5 py-3 border-b border-slate-800/80 bg-slate-900/95 sticky top-0 z-30 shrink-0">
      <div className="flex items-center space-x-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setCurrentView('hosts')}
          className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:text-white active:bg-slate-700 transition-colors shrink-0"
          title="Back to Main Menu"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-white truncate leading-tight">{title}</h2>
          {subtitle && <p className="text-[11px] text-slate-400 truncate mt-0.5">{subtitle}</p>}
        </div>
      </div>

      {action && <div className="shrink-0 ml-2">{action}</div>}
    </div>
  );
};
