import React, { useState } from 'react';
import { FileText, Download, Terminal, Clock } from 'lucide-react';

export const SessionLogViewer: React.FC = () => {
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [logs] = useState<
    Array<{
      id: string;
      hostName: string;
      filename: string;
      date: string;
      size: string;
      preview: string;
    }>
  >([]);

  return (
    <div className="h-full w-full flex flex-col p-6 bg-slate-950 overflow-y-auto select-none">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-100 flex items-center space-x-2 font-mono">
          <FileText className="text-emerald-400" size={22} />
          <span>Session Logs & Audit Trails</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Automated background session output logging via tokio async file I/O to your local application data directory.
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 border border-dashed border-slate-800/80 rounded-xl bg-slate-900/20 text-center my-6">
          <FileText className="w-10 h-10 text-slate-600 mb-3" />
          <h3 className="text-sm font-semibold text-slate-300">No session logs recorded yet</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            Terminal audit session logs will automatically appear here once SSH connections are established.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Log File List */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">
              Recorded Sessions
            </h2>
            {logs.map((log) => (
              <div
                key={log.id}
                onClick={() => setSelectedLogId(log.id)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  selectedLogId === log.id
                    ? 'bg-slate-900 border-emerald-500/70 shadow-sm'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-slate-200 font-mono truncate">
                    {log.hostName}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">{log.size}</span>
                </div>
                <div className="flex items-center space-x-1 text-[11px] text-slate-400 mt-1">
                  <Clock size={11} className="text-slate-500" />
                  <span>{log.date}</span>
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-1 truncate">
                  {log.filename}
                </div>
              </div>
            ))}
          </div>

          {/* Log Viewer Preview */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-[520px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Terminal size={14} className="text-emerald-400" />
                <span className="text-xs font-semibold text-slate-200 font-mono">
                  Log Content Preview
                </span>
              </div>
              <button
                type="button"
                className="flex items-center space-x-1 px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 transition-colors"
              >
                <Download size={12} />
                <span>Export .log</span>
              </button>
            </div>

            <pre className="flex-1 mt-3 p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 overflow-auto whitespace-pre-wrap leading-relaxed select-text">
              {logs.find((l) => l.id === selectedLogId)?.preview || 'Select a log to view output'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

