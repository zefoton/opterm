import React from 'react';
import { Play, ShieldAlert, Check, X, ShieldCheck } from 'lucide-react';
import type { AiActionCard as ActionCardType } from '../../types';
import { useAiStore } from '../../store/useAiStore';

interface AiActionCardProps {
  card: ActionCardType;
}

export const AiActionCard: React.FC<AiActionCardProps> = ({ card }) => {
  const { executeActionCard, rejectActionCard } = useAiStore();

  return (
    <div className="mt-3 p-3 rounded-lg bg-bezn-darkest border border-bezn-border/80 shadow-md space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <div className="flex items-center space-x-1.5 font-mono">
          {card.isReadOnly ? (
            <span className="flex items-center space-x-1 text-emerald-400">
              <ShieldCheck size={12} />
              <span>Read-Only (Safe)</span>
            </span>
          ) : (
            <span className="flex items-center space-x-1 text-amber-400">
              <ShieldAlert size={12} />
              <span>State Modifying</span>
            </span>
          )}
        </div>

        {card.status === 'executed' && (
          <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-[10px] font-mono flex items-center space-x-1">
            <Check size={10} />
            <span>Executed</span>
          </span>
        )}

        {card.status === 'rejected' && (
          <span className="px-2 py-0.5 rounded bg-rose-950/80 border border-rose-800 text-rose-300 text-[10px] font-mono flex items-center space-x-1">
            <X size={10} />
            <span>Rejected</span>
          </span>
        )}
      </div>

      <pre className="p-2 rounded bg-bezn-panel border border-bezn-border text-xs font-mono text-sky-300 overflow-x-auto whitespace-pre-wrap break-all">
        {card.command}
      </pre>

      <p className="text-[11px] text-slate-400">{card.description}</p>

      {card.status === 'pending' && (
        <div className="flex items-center justify-end space-x-2 pt-2 border-t border-bezn-border/50">
          <button
            onClick={() => rejectActionCard(card.id)}
            className="px-2.5 py-1 rounded bg-bezn-panel hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-[11px] transition-colors"
          >
            Reject
          </button>

          {card.isReadOnly && (
            <button
              onClick={() => executeActionCard(card)}
              className="flex items-center space-x-1 px-2.5 py-1 rounded bg-emerald-950/70 hover:bg-emerald-900/80 border border-emerald-700/60 text-emerald-300 text-[11px] font-medium transition-all"
            >
              <Check size={11} />
              <span>Auto-Run Read-Only</span>
            </button>
          )}

          <button
            onClick={() => executeActionCard(card)}
            className="flex items-center space-x-1 px-3 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold shadow-sm transition-all"
          >
            <Play size={10} fill="currentColor" />
            <span>Run in Pane</span>
          </button>
        </div>
      )}
    </div>
  );
};

