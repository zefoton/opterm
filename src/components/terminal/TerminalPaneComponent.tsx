import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import {
  Columns,
  Rows,
  X,
  Wifi,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAiStore } from '../../store/useAiStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { getTerminalTheme } from '../../themes/terminalThemes';
import { OsDistroIcon } from '../common/OsDistroIcon';

interface TerminalPaneProps {
  paneId: string;
  hostId: string;
  hostName: string;
}

export const TerminalPaneComponent: React.FC<TerminalPaneProps> = ({
  paneId,
  hostId,
  hostName,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  const {
    activePaneId,
    setActivePaneId,
    splitPane,
    closePane,
    settings,
    hosts,
  } = useAppStore();
  const { updatePaneBuffer } = useAiStore();

  const [statusText, setStatusText] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [reconnectNonce, setReconnectNonce] = useState(0);

  const isFocused = activePaneId === paneId;
  const host = hosts.find((h) => h.id === hostId);
  const isLocalHost =
    !hostId || hostId === 'host-local' || hostId === 'local' || hostId.startsWith('local-');

  useEffect(() => {
    if (!containerRef.current) return;

    let isDisposed = false;
    let unlistenData: (() => void) | null = null;
    let unlistenStatus: (() => void) | null = null;
    let rafId: number | null = null;

    const activeTheme = getTerminalTheme(settings.theme);

    const term = new Terminal({
      fontFamily: `"${settings.fontFamily}", "Cascadia Code", "Consolas", monospace`,
      fontSize: settings.fontSize || 14,
      cursorStyle: settings.cursorStyle || 'block',
      cursorBlink: settings.cursorBlink ?? true,
      scrollback: settings.scrollbackLimit || 5000,
      allowProposedApi: true,
      convertEol: true,
      theme: activeTheme,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);

    term.open(containerRef.current);
    termRef.current = term;
    fitAddonRef.current = fitAddon;

    const ringLines: string[] = [];

    // Synchronize xterm.js dimensions with DOM container and notify backend PTY
    const syncDimensions = (notifyBackend = true): { cols: number; rows: number } => {
      if (isDisposed || !containerRef.current) {
        return { cols: term.cols || 80, rows: term.rows || 24 };
      }
      try {
        if (
          containerRef.current.clientWidth > 0 &&
          containerRef.current.clientHeight > 0
        ) {
          fitAddon.fit();
        }
      } catch {
        // Ignore fit error when hidden
      }
      const cols = Math.max(term.cols || 80, 40);
      const rows = Math.max(term.rows || 24, 10);
      if (notifyBackend) {
        TauriIpcService.resizePty(paneId, cols, rows).catch(() => {});
      }
      return { cols, rows };
    };

    const initSession = async () => {
      setStatusText('connecting');

      // Wait for layout paint via requestAnimationFrame so containerRef has exact pixel width/height
      await new Promise<void>((resolve) => {
        rafId = requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      if (isDisposed) return;

      // Measure & fit terminal BEFORE opening the SSH stream so initial prompt has exact width
      const { cols, rows } = syncDimensions(false);

      unlistenStatus = await TauriIpcService.listenPtyStatus(paneId, (status: string) => {
        if (isDisposed) return;
        if (status === 'connected') {
          setStatusText('connected');
          requestAnimationFrame(() => {
            syncDimensions(true);
          });
        } else if (status === 'connecting') {
          setStatusText('connecting');
        } else if (status === 'disconnected') {
          setStatusText('disconnected');
        }
      });

      unlistenData = await TauriIpcService.listenPtyOutput(paneId, (data: string) => {
        if (isDisposed) return;
        setStatusText('connected');
        term.write(data);

        const lines = data.split(/\r?\n/);
        for (const l of lines) {
          const clean = l.trim();
          if (clean) {
            ringLines.push(clean);
            if (ringLines.length > 100) ringLines.shift();
          }
        }
        updatePaneBuffer(paneId, hostName, [...ringLines]);
      });

      try {
        const ok = await TauriIpcService.openSshSession(
          paneId,
          hostId,
          cols,
          rows,
          false,
          settings.defaultTmuxSession
        );
        if (!isDisposed) {
          setStatusText(ok ? 'connected' : 'disconnected');
          if (ok) {
            requestAnimationFrame(() => {
              syncDimensions(true);
            });
          }
        }
      } catch (err) {
        if (!isDisposed) {
          setStatusText('disconnected');
          term.writeln(`\r\n\x1b[1;31m[Connection Error]\x1b[0m ${String(err)}`);
        }
      }
    };

    initSession();

    const collectLeafPaneIds = (node: import('../../types').TerminalPaneNode): string[] => {
      if (node.type === 'leaf' && node.paneId) return [node.paneId];
      if (node.children) return node.children.flatMap(collectLeafPaneIds);
      return [];
    };

    const dataDisposable = term.onData((data) => {
      const state = useAppStore.getState();
      if (state.broadcastInput) {
        const activeTab = state.tabs.find((t) => t.id === state.activeTabId);
        if (activeTab) {
          const allPanes = collectLeafPaneIds(activeTab.rootNode);
          allPanes.forEach((pid) => {
            TauriIpcService.writePty(pid, data);
          });
          return;
        }
      }
      TauriIpcService.writePty(paneId, data);
    });

    const resizeObserver = new ResizeObserver(() => {
      if (isDisposed) return;
      requestAnimationFrame(() => {
        syncDimensions(true);
      });
    });

    resizeObserver.observe(containerRef.current);

    return () => {
      isDisposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      dataDisposable.dispose();
      if (unlistenData) unlistenData();
      if (unlistenStatus) unlistenStatus();
      term.dispose();
    };
  }, [paneId, hostId, reconnectNonce]);

  // Dynamically apply theme, font, or cursor updates on settings change
  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.fontFamily = `"${settings.fontFamily}", "Cascadia Code", "Consolas", monospace`;
      termRef.current.options.fontSize = settings.fontSize;
      termRef.current.options.cursorStyle = settings.cursorStyle;
      termRef.current.options.cursorBlink = settings.cursorBlink;
      termRef.current.options.theme = getTerminalTheme(settings.theme);
      requestAnimationFrame(() => {
        try {
          fitAddonRef.current?.fit();
          if (termRef.current) {
            TauriIpcService.resizePty(
              paneId,
              termRef.current.cols,
              termRef.current.rows
            ).catch(() => {});
          }
        } catch {
          // ignore
        }
      });
    }
  }, [
    settings.fontFamily,
    settings.fontSize,
    settings.cursorStyle,
    settings.cursorBlink,
    settings.theme,
    paneId,
  ]);

  const handleClearTerminal = (e: React.MouseEvent) => {
    e.stopPropagation();
    termRef.current?.clear();
  };

  const handleReconnect = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await TauriIpcService.closePty(paneId);
    setReconnectNonce((n) => n + 1);
  };

  return (
    <div
      onClick={() => setActivePaneId(paneId)}
      style={{
        borderColor: isFocused ? 'var(--accent-color)' : 'var(--border-color)',
        backgroundColor: getTerminalTheme(settings.theme).background,
      }}
      className="h-full w-full flex flex-col rounded-[8px] border overflow-hidden transition-colors shadow-md"
    >
      {/* Pane Top Mini Header */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
        }}
        className="h-8 border-b px-3 flex items-center justify-between select-none shrink-0"
      >
        <div className="flex items-center space-x-2 min-w-0">
          <OsDistroIcon
            distro={isLocalHost ? 'local' : host?.osDistro || 'linux'}
            size={15}
          />
          <span className="text-xs font-medium text-white truncate">{hostName}</span>
          {host && !isLocalHost && (
            <span className="text-[11px] font-mono text-slate-400 truncate">
              ({host.username}@{host.hostname}:{host.port})
            </span>
          )}
          <span
            className={`inline-flex items-center space-x-1 text-[10px] font-mono px-1.5 py-0.5 rounded border ${
              statusText === 'connected'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : statusText === 'connecting'
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}
          >
            <Wifi className="w-2.5 h-2.5" />
            <span>
              {statusText === 'connected'
                ? 'Connected'
                : statusText === 'connecting'
                ? 'Connecting...'
                : 'Disconnected'}
            </span>
          </span>
        </div>

        {/* Pane Controls (Clean icon-only controls without Ask OpTerm button) */}
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={handleClearTerminal}
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Clear Terminal Buffer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleReconnect}
            className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Reconnect SSH Session"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              splitPane(paneId, 'vertical');
            }}
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Split Vertically (Side-by-Side)"
          >
            <Columns className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              splitPane(paneId, 'horizontal');
            }}
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Split Horizontally (Stacked)"
          >
            <Rows className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closePane(paneId);
            }}
            className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Close Split Pane"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Canvas Container */}
      <div
        ref={containerRef}
        className="flex-1 w-full overflow-hidden p-2"
        style={{ backgroundColor: getTerminalTheme(settings.theme).background }}
      />
    </div>
  );
};
