import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  children: React.ReactNode;
}

export const MobileSubViewWrapper: React.FC<Props> = ({ title, subtitle, onBack, children }) => {
  const { setCurrentView } = useAppStore();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      setCurrentView('hosts');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 overflow-hidden select-none">
      {/* Mobile Top Navigation Bar */}
      <div className="flex md:hidden items-center justify-between px-3.5 py-3 border-b border-slate-800/80 bg-slate-900/95 sticky top-0 z-30 shrink-0">
        <button
          type="button"
          onClick={handleBack}
          className="flex items-center space-x-2.5 text-slate-200 hover:text-white active:scale-95 transition-all cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
            <ChevronLeft className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-left min-w-0">
            <span className="text-xs font-bold text-white block truncate leading-tight">{title}</span>
            <span className="text-[10px] text-slate-400 block truncate">{subtitle || 'Kembali ke Menu'}</span>
          </div>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
};
