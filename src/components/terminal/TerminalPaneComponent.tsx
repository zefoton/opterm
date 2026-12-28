import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebglAddon } from '@xterm/addon-webgl';
import { SearchAddon } from '@xterm/addon-search';
import '@xterm/xterm/css/xterm.css';
import {
  Columns,
  Rows,
  X,
  Wifi,
  RotateCcw,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldAlert,
  Edit3,
  Plug,
  Copy,
  ClipboardPaste,
  CheckSquare,
  Eraser,
  Search,
  ChevronUp,
  ChevronDown,
  FileCode,
  Download,
  ExternalLink,
  Link2,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAiStore } from '../../store/useAiStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { getTerminalTheme } from '../../themes/terminalThemes';
import { OsDistroIcon } from '../common/OsDistroIcon';
import type { KnownHostItem } from '../../types';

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
  const searchAddonRef = useRef<SearchAddon | null>(null);
  const lastPasteTimeRef = useRef<number>(0);

  // In-terminal search state (Ctrl + Shift + F)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatchCase, setSearchMatchCase] = useState(false);

  // Custom BDS Context Menu state (Right click)
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number; linkUrl?: string } | null>(null);
  const hoveredLinkUrlRef = useRef<string | null>(null);
  const [hoveredLinkBadge, setHoveredLinkBadge] = useState<string | null>(null);

  // SSH Seamless Auto-reconnection state
  const [autoReconnectSec, setAutoReconnectSec] = useState<number | null>(null);
  const autoReconnectTimerRef = useRef<number | null>(null);
  const hasEverConnectedRef = useRef<boolean>(false);
  const reconnectAttemptsRef = useRef<number>(0);

  const cancelAutoReconnect = () => {
    if (autoReconnectTimerRef.current !== null) {
      clearInterval(autoReconnectTimerRef.current);
      autoReconnectTimerRef.current = null;
    }
    setAutoReconnectSec(null);
  };

  const triggerAutoReconnect = () => {
    if (autoReconnectTimerRef.current !== null) return;
    if (!hasEverConnectedRef.current || reconnectAttemptsRef.current >= 3) {
      setLastError((prev) => prev || 'Remote SSH session closed by server.');
      return;
    }
    reconnectAttemptsRef.current += 1;
    let countdown = 5;
    setAutoReconnectSec(countdown);
    autoReconnectTimerRef.current = window.setInterval(() => {
      countdown -= 1;
      if (countdown <= 0) {
        cancelAutoReconnect();
        setReconnectNonce((n) => n + 1);
      } else {
        setAutoReconnectSec(countdown);
      }
    }, 1000);
  };

  // Close context menu on outside click or escape
  useEffect(() => {
    if (!contextMenuPos) return;
    const handleOutsideClick = () => setContextMenuPos(null);
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenuPos(null);
    };
    window.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [contextMenuPos]);

  const {
    activePaneId,
    setActivePaneId,
    activeTabId,
    splitPane,
    closePane,
    settings,
    hosts,
    keys,
    saveHost,
    saveKnownHost,
    openDrawer,
    contextualDrawer,
  } = useAppStore();
  const { updatePaneBuffer } = useAiStore();

  const [statusText, setStatusText] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [reconnectNonce, setReconnectNonce] = useState(0);
  const [showLogs, setShowLogs] = useState(false);
  const [connLogs, setConnLogs] = useState<string[]>([]);

  // Terminal Font Zoom state & handlers
  const [zoomFeedback, setZoomFeedback] = useState<string | null>(null);
  const zoomFeedbackTimer = useRef<number | null>(null);

  const triggerZoomFeedback = (size: number) => {
    const percent = Math.round((size / 14) * 100);
    setZoomFeedback(`${percent}% (${size}px)`);
    if (zoomFeedbackTimer.current) clearTimeout(zoomFeedbackTimer.current);
    zoomFeedbackTimer.current = window.setTimeout(() => {
      setZoomFeedback(null);
    }, 1200);
  };

  const handleZoomIn = () => {
    const s = useAppStore.getState().settings;
    const cur = s.fontSize || 14;
    const next = Math.min(cur + 1, 32);
    if (next !== cur) {
      useAppStore.getState().saveSettings({ ...s, fontSize: next });
      triggerZoomFeedback(next);
    }
  };

  const handleZoomOut = () => {
    const s = useAppStore.getState().settings;
    const cur = s.fontSize || 14;
    const next = Math.max(cur - 1, 8);
    if (next !== cur) {
      useAppStore.getState().saveSettings({ ...s, fontSize: next });
      triggerZoomFeedback(next);
    }
  };

  const isFocused = activePaneId === paneId;
  const host = hosts.find((h) => h.id === hostId);
  const isLocalHost =
    !hostId || hostId === 'host-local' || hostId === 'local' || hostId.startsWith('local-');

  // Inline credential retry state
  const [retryPassword, setRetryPassword] = useState(host?.password || '');
  const [showRetryPassword, setShowRetryPassword] = useState(false);
  const [retryKeyId, setRetryKeyId] = useState(host?.privateKeyId || '');
  const [retryUsername, setRetryUsername] = useState(host?.username || 'root');
  const [retryPort, setRetryPort] = useState(host?.port || 22);
  const [lastError, setLastError] = useState<string | null>(null);
  const [dismissedError, setDismissedError] = useState(false);
  const [isSavingRetry, setIsSavingRetry] = useState(false);
  const [knownHostPrompt, setKnownHostPrompt] = useState<KnownHostItem | null>(null);
  const [fingerprintMismatch, setFingerprintMismatch] = useState<{
    hostname: string;
    port: number;
    keyType: string;
    expectedFingerprint: string;
    actualFingerprint: string;
  } | null>(null);

  // Sync state when host changes
  useEffect(() => {
    if (host) {
      setRetryPassword(host.password || '');
      setRetryKeyId(host.privateKeyId || '');
      setRetryUsername(host.username || 'root');
      setRetryPort(host.port || 22);
      setLastError(null);
      setDismissedError(false);
      setFingerprintMismatch(null);
    }
  }, [host]);

  useEffect(() => {
    if (!containerRef.current) return;

    let isDisposed = false;
    let unlistenData: (() => void) | null = null;
    let unlistenStatus: (() => void) | null = null;
    let rafId: number | null = null;
    let resizeTimer: number | null = null;
    let telemetryRafId: number | null = null;
    let writeRafId: number | null = null;

    const activeTheme = getTerminalTheme(settings.theme);

    const term = new Terminal({
      fontFamily: `"${settings.fontFamily}", "Cascadia Mono", "Cascadia Code", "Consolas", "Courier New", monospace`,
      fontSize: settings.fontSize || 14,
      lineHeight: 1.15,
      letterSpacing: 0,
      cursorStyle: settings.cursorStyle || 'block',
      cursorBlink: settings.cursorBlink ?? true,
      scrollback: Math.min(Math.max(settings.scrollbackLimit || 5000, 100), 100000),
      scrollOnUserInput: true,
      smoothScrollDuration: 0,
      windowsPty: {
        backend: 'conpty',
        buildNumber: 19041,
      },
      allowProposedApi: true,
      convertEol: false,
      customGlyphs: true,
      rescaleOverlappingGlyphs: true,
      theme: activeTheme,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);

    const searchAddon = new SearchAddon();
    term.loadAddon(searchAddon);
    searchAddonRef.current = searchAddon;

    // Register Link Provider: Direct Left-Click (when not selecting) or Ctrl/Cmd+Click to open URL in default browser
    term.registerLinkProvider({
      provideLinks(bufferLineNumber, callback) {
        const line = term.buffer.active.getLine(bufferLineNumber - 1);
        if (!line) {
          callback(undefined);
          return;
        }
        const text = line.translateToString(true);
        const urlRegex = /(?:https?:\/\/|www\.|localhost:\d+|\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+|\/))[^\s<>"'`\x00-\x1f]+/gi;
        const matches: Array<{
          startIndex: number;
          length: number;
          url: string;
        }> = [];

        let match: RegExpExecArray | null;
        while ((match = urlRegex.exec(text)) !== null) {
          let cleanUrl = match[0].replace(/[.,;:!?]+$/, '');
          while (cleanUrl.endsWith(')') && (cleanUrl.match(/\(/g)?.length || 0) < (cleanUrl.match(/\)/g)?.length || 0)) {
            cleanUrl = cleanUrl.slice(0, -1);
          }
          while (cleanUrl.endsWith(']') && (cleanUrl.match(/\[/g)?.length || 0) < (cleanUrl.match(/\]/g)?.length || 0)) {
            cleanUrl = cleanUrl.slice(0, -1);
          }
          if (!cleanUrl) continue;
          const targetUrl = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
          const finalUrl = /^(?:localhost|\d{1,3}\.)/i.test(cleanUrl) && !/^https?:\/\//i.test(cleanUrl)
            ? `http://${cleanUrl}`
            : targetUrl;
          matches.push({
            startIndex: match.index + 1,
            length: cleanUrl.length,
            url: finalUrl,
          });
        }

        if (matches.length === 0) {
          callback(undefined);
          return;
        }

        const links = matches.map((m) => ({
          range: {
            start: { x: m.startIndex, y: bufferLineNumber },
            end: { x: m.startIndex + m.length - 1, y: bufferLineNumber },
          },
          text: m.url,
          activate(event: MouseEvent, linkText: string) {
            if (event.button === 0 && !term.hasSelection()) {
              TauriIpcService.openExternalUrl(linkText).catch(() => {});
            }
          },
          hover(_event: MouseEvent, linkText: string) {
            hoveredLinkUrlRef.current = linkText;
            setHoveredLinkBadge(linkText);
            term.element?.style.setProperty('cursor', 'pointer');
          },
          leave() {
            hoveredLinkUrlRef.current = null;
            setHoveredLinkBadge(null);
            term.element?.style.removeProperty('cursor');
          },
        }));

        callback(links);
      },
    });

    term.open(containerRef.current);

    let webglAddon: WebglAddon | null = null;

    termRef.current = term;
    fitAddonRef.current = fitAddon;

    // Custom Key Event Handler for Instant Zoom & Terminal Copy/Paste
    term.attachCustomKeyEventHandler((e) => {
      if (e.ctrlKey || e.metaKey) {
        // Zoom In: Ctrl + Plus, Ctrl + =, NumpadAdd
        if (e.key === '=' || e.key === '+' || e.code === 'NumpadAdd' || e.code === 'Equal') {
          if (e.type === 'keydown') {
            handleZoomIn();
          }
          return false;
        }
        // Zoom Out: Ctrl + Minus, NumpadSubtract
        if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract' || e.code === 'Minus') {
          if (e.type === 'keydown') {
            handleZoomOut();
          }
          return false;
        }

        // Ctrl + Shift + F: Toggle In-Terminal Search HUD
        if (e.shiftKey && (e.key === 'F' || e.key === 'f' || e.code === 'KeyF')) {
          e.preventDefault();
          e.stopPropagation();
          if (e.type === 'keydown' && !e.repeat) {
            setSearchOpen((prev) => !prev);
          }
          return false;
        }

        // Ctrl + Shift + C: Copy selected text to system clipboard
        if (e.shiftKey && (e.key === 'C' || e.key === 'c' || e.code === 'KeyC')) {
          e.preventDefault();
          e.stopPropagation();
          if (e.type === 'keydown' && !e.repeat) {
            const selection = term.getSelection();
            if (selection) {
              TauriIpcService.writeClipboardText(selection).catch(() => {});
            }
          }
          return false;
        }
        // Ctrl + Shift + V: Paste from system clipboard directly to active terminal (debounced to prevent duplicate paste)
        if (e.shiftKey && (e.key === 'V' || e.key === 'v' || e.code === 'KeyV')) {
          e.preventDefault();
          e.stopPropagation();
          if (e.type === 'keydown' && !e.repeat) {
            const now = Date.now();
            if (now - lastPasteTimeRef.current > 150) {
              lastPasteTimeRef.current = now;
              TauriIpcService.readClipboardText()
                .then((text) => {
                  if (text && termRef.current) {
                    termRef.current.paste(text);
                  }
                })
                .catch(() => {});
            }
          }
          return false;
        }
        // Copy selection
        if ((e.key === 'c' || e.key === 'C') && term.hasSelection()) {
          return true;
        }
        // Paste clipboard
        if (e.key === 'v' || e.key === 'V') {
          return true;
        }
      }

      // Alt + Shift + D/H: Split Pane
      if (e.altKey && e.shiftKey) {
        if (e.key === 'D' || e.key === 'd' || e.code === 'KeyD') {
          e.preventDefault();
          e.stopPropagation();
          if (e.type === 'keydown' && !e.repeat) {
            splitPane(paneId, 'vertical');
          }
          return false;
        }
        if (e.key === 'H' || e.key === 'h' || e.code === 'KeyH') {
          e.preventDefault();
          e.stopPropagation();
          if (e.type === 'keydown' && !e.repeat) {
            splitPane(paneId, 'horizontal');
          }
          return false;
        }
      }
      return true;
    });

    // Handle Ctrl + MouseWheel inside terminal canvas
    const containerDom = containerRef.current;
    const handleWheelZoom = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        if (e.deltaY < 0) {
          handleZoomIn();
        } else if (e.deltaY > 0) {
          handleZoomOut();
        }
      }
    };
    containerDom?.addEventListener('wheel', handleWheelZoom, { passive: false });

    const ringLines: string[] = [];
    const pendingLogLines: string[] = [];
    const flushTelemetry = () => {
      telemetryRafId = null;
      if (isDisposed) return;
      if (pendingLogLines.length > 0) {
        const lines = pendingLogLines.splice(0, pendingLogLines.length);
        setConnLogs((prev) => [...prev.slice(-30), ...lines]);
      }
      updatePaneBuffer(paneId, hostName, ringLines.slice());
    };
    const scheduleTelemetry = () => {
      if (telemetryRafId === null) telemetryRafId = requestAnimationFrame(flushTelemetry);
    };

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
          term.refresh(0, term.rows - 1);
        }
      } catch {
        // Ignore fit error when hidden
      }
      const cols = Math.max(term.cols || 80, 20);
      const rows = Math.max(term.rows || 24, 5);
      if (notifyBackend) {
        if (resizeTimer !== null) window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          resizeTimer = null;
          TauriIpcService.resizePty(paneId, cols, rows).catch(() => {});
        }, 60);
      }
      return { cols, rows };
    };

    const initSession = async () => {
      setStatusText('connecting');
      setConnLogs([
        `[OpTerm] Initializing ${isLocalHost ? 'local shell' : 'SSH PTY'} session...`,
        ...(host && !isLocalHost ? [`[OpTerm] Target: ${host.username}@${host.hostname}:${host.port}`] : []),
      ]);

      // Wait for layout paint via requestAnimationFrame so containerRef has exact pixel width/height
      await new Promise<void>((resolve) => {
        rafId = requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      if (isDisposed) return;

      // Measure & fit terminal BEFORE loading WebGL and opening the SSH stream so canvas has exact non-zero dimensions
      const { cols, rows } = syncDimensions(false);

      if (!webglAddon && containerRef.current && containerRef.current.clientWidth > 0) {
        try {
          webglAddon = new WebglAddon();
          webglAddon.onContextLoss(() => {
            console.warn('[Terminal] WebGL context lost. Gracefully falling back to standard 2D canvas.');
            webglAddon?.dispose();
            webglAddon = null;
          });
          term.loadAddon(webglAddon);
          term.refresh(0, term.rows - 1);
        } catch (e) {
          console.warn('[Terminal] WebGL unavailable or context limit exceeded. Using 2D canvas.', e);
          webglAddon = null;
        }
      }

      unlistenStatus = await TauriIpcService.listenPtyStatus(paneId, (status: string) => {
        if (isDisposed) return;
        if (status === 'connected') {
          hasEverConnectedRef.current = true;
          reconnectAttemptsRef.current = 0;
          setStatusText('connected');
          setDismissedError(false);
          cancelAutoReconnect();
          requestAnimationFrame(() => {
            syncDimensions(true);
            if (useAppStore.getState().activePaneId === paneId) {
              term.focus();
            }
          });
        } else if (status === 'connecting') {
          setStatusText('connecting');
          cancelAutoReconnect();
        } else if (status === 'disconnected') {
          setStatusText('disconnected');
          if (!isLocalHost) {
            triggerAutoReconnect();
          }
        } else if (status === 'error' || status.startsWith('error:')) {
          setStatusText('disconnected');
          const detail = status.startsWith('error:')
            ? status.slice(6).trim()
            : 'SSH session encountered an error or failed to authenticate';
          if (detail.startsWith('FINGERPRINT_CHANGED|')) {
            try {
              const parsed = JSON.parse(detail.slice('FINGERPRINT_CHANGED|'.length));
              setFingerprintMismatch(parsed);
              setLastError(
                `The ${parsed.keyType} fingerprint for ${parsed.hostname}:${parsed.port} has changed.`
              );
            } catch {
              setLastError(detail);
            }
          } else {
            setFingerprintMismatch(null);
            setLastError(detail);
          }
        }
      });

      let writeCoalesceBuf = '';
      const flushCoalescedWrite = () => {
        writeRafId = null;
        if (isDisposed || !writeCoalesceBuf) return;
        const batch = writeCoalesceBuf;
        writeCoalesceBuf = '';
        term.write(batch);
      };

      unlistenData = await TauriIpcService.listenPtyOutput(paneId, (data: string) => {
        if (isDisposed) return;

        // Instant zero-delay write on first chunk; coalesce high-frequency bursts onto animation frame
        if (writeRafId === null && writeCoalesceBuf.length === 0) {
          term.write(data);
          writeRafId = requestAnimationFrame(flushCoalescedWrite);
        } else {
          writeCoalesceBuf += data;
          if (writeRafId === null) {
            writeRafId = requestAnimationFrame(flushCoalescedWrite);
          }
        }

        // If local shell emits anything, mark connected
        if (isLocalHost && statusText !== 'connected') {
          if (!data.includes('[Session disconnected]') && data.trim().length > 0) {
            setStatusText('connected');
            setDismissedError(false);
          }
        }

        // Fast lightweight tail sampling for AI telemetry (cap to last 4KB to prevent main-thread blocking on huge dumps)
        const sample = data.length > 4096 ? data.slice(-4096) : data;
        const lines = sample.split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
          const clean = lines[i].replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '').trim();
          if (clean) {
            ringLines.push(clean);
            if (ringLines.length > 150) ringLines.shift();
            if (pendingLogLines.length < 30) {
              pendingLogLines.push(clean);
            }
          }
        }
        scheduleTelemetry();
      });

      try {
        const ok = await TauriIpcService.openSshSession(
          paneId,
          hostId,
          cols,
          rows
        );
        if (!isDisposed) {
          if (!ok) {
            setStatusText('disconnected');
          } else if (isLocalHost) {
            setStatusText('connected');
          }
          if (ok) {
            requestAnimationFrame(() => {
              syncDimensions(true);
              if (useAppStore.getState().activePaneId === paneId) {
                term.focus();
              }
            });
          }
        }
      } catch (err) {
        if (!isDisposed) {
          setStatusText('disconnected');
          setLastError(String(err));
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
      // Preserve CPR (\x1b[row;colR) for local ConPTY (PSEUDOCONSOLE_INHERIT_CURSOR waits for it to unblock output)
      const cleaned = isLocalHost
        ? data.replace(/\x1b\[\?[0-9;]*c/g, '').replace(/\x1b\[>[0-9;]*c/g, '')
        : data
            .replace(/\x1b\[\?[0-9;]*c/g, '')
            .replace(/\x1b\[>[0-9;]*c/g, '')
            .replace(/\x1b\[[0-9]+;[0-9]+R/g, '');
      if (!cleaned) return;

      const state = useAppStore.getState();
      if (state.broadcastInput) {
        const activeTab = state.tabs.find((t) => t.id === state.activeTabId);
        if (activeTab) {
          const allPanes = collectLeafPaneIds(activeTab.rootNode);
          allPanes.forEach((pid) => {
            TauriIpcService.writePty(pid, cleaned);
          });
          return;
        }
      }
      TauriIpcService.writePty(paneId, cleaned);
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
      cancelAutoReconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      if (telemetryRafId !== null) cancelAnimationFrame(telemetryRafId);
      if (writeRafId !== null) cancelAnimationFrame(writeRafId);
      containerDom?.removeEventListener('wheel', handleWheelZoom);
      resizeObserver.disconnect();
      dataDisposable.dispose();
      if (unlistenData) unlistenData();
      if (unlistenStatus) unlistenStatus();
      webglAddon?.dispose();
      term.dispose();
    };
  }, [paneId, hostId, reconnectNonce]);

  // Dynamically apply theme, font, or cursor updates on settings change
  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.fontFamily = `"${settings.fontFamily}", "Cascadia Mono", "Cascadia Code", "Consolas", "Courier New", monospace`;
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

  // Instant fit, resize & focus restore on tab activation, pane focus, or drawer toggle
  useEffect(() => {
    const doRefit = () => {
      try {
        if (!containerRef.current || containerRef.current.clientWidth === 0) return;
        fitAddonRef.current?.fit();
        if (termRef.current) {
          termRef.current.refresh(0, termRef.current.rows - 1);
          TauriIpcService.resizePty(
            paneId,
            termRef.current.cols,
            termRef.current.rows
          ).catch(() => {});
          if (isFocused && statusText === 'connected') {
            termRef.current.focus();
          }
        }
      } catch {
        // ignore
      }
    };

    // Immediate attempt + delayed settle attempt
    doRefit();
    const timer = setTimeout(doRefit, 60);
    const settleTimer = setTimeout(doRefit, 180);
    return () => {
      clearTimeout(timer);
      clearTimeout(settleTimer);
    };
  }, [activeTabId, paneId, isFocused, statusText, contextualDrawer.isOpen]);

  const handleReconnect = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    cancelAutoReconnect();
    setDismissedError(false);
    setLastError(null);
    await TauriIpcService.closePty(paneId);
    setReconnectNonce((n) => n + 1);
  };

  const handleRetryAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!host) return;
    setIsSavingRetry(true);
    try {
      const updatedHost = {
        ...host,
        username: retryUsername.trim() || 'root',
        port: Number(retryPort) || 22,
        password: retryPassword,
        privateKeyId: retryKeyId,
        authType: (retryKeyId ? 'privateKey' : 'password') as 'password' | 'privateKey',
        updatedAt: new Date().toISOString(),
      };
      await saveHost(updatedHost);
      setDismissedError(false);
      setLastError(null);
      await TauriIpcService.closePty(paneId);
      setReconnectNonce((n) => n + 1);
    } catch (err) {
      console.error('Failed to update host and retry', err);
    } finally {
      setIsSavingRetry(false);
    }
  };

  const handleTrustHostKey = async () => {
    if (!host) return;
    const target = fingerprintMismatch;
    const newKnownHost: KnownHostItem = {
      id: `kh-${host.hostname}-${host.port}-${(target?.keyType || 'ED25519').toLowerCase()}`,
      hostname: target?.hostname || host.hostname,
      port: target?.port || host.port,
      keyType: target?.keyType || knownHostPrompt?.keyType || 'ED25519',
      fingerprint: target?.actualFingerprint || knownHostPrompt?.fingerprint || '',
      trusted: true,
      firstSeen: new Date().toISOString(),
    };
    await saveKnownHost(newKnownHost);
    setKnownHostPrompt(null);
    setFingerprintMismatch(null);
    handleReconnect();
  };

  return (
    <div
      onClick={() => {
        setActivePaneId(paneId);
        if (statusText === 'connected' && !termRef.current?.hasSelection()) {
          termRef.current?.focus();
        }
      }}
      style={{
        borderColor: isFocused ? 'var(--accent-color)' : 'var(--border-color)',
        backgroundColor: getTerminalTheme(settings.theme).background,
      }}
      className="h-full w-full flex flex-col rounded-[12px] border overflow-hidden transition-colors shadow-md relative"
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
            className={`inline-flex items-center space-x-1 text-[10px] font-mono px-1.5 py-0.5 rounded-md border ${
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

          {autoReconnectSec !== null && (
            <span className="inline-flex items-center space-x-1 text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 animate-pulse">
              <span>Auto-reconnecting in {autoReconnectSec}s</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  cancelAutoReconnect();
                }}
                className="ml-1 text-amber-400 hover:text-white underline cursor-pointer"
              >
                Cancel
              </button>
            </span>
          )}
        </div>

        {/* Pane Controls */}
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSearchOpen((prev) => !prev);
            }}
            className={`p-1 rounded-lg transition-colors cursor-pointer ${
              searchOpen
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Find in Buffer (Ctrl+Shift+F)"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => handleReconnect(e)}
            className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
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
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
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
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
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
            className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Close Split Pane"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Canvas Container */}
      <div
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setContextMenuPos({
            x: e.clientX,
            y: e.clientY,
            linkUrl: hoveredLinkUrlRef.current || undefined,
          });
        }}
        className="relative flex-1 w-full overflow-hidden"
      >
        <div
          ref={containerRef}
          className="h-full w-full overflow-hidden"
          style={{ backgroundColor: getTerminalTheme(settings.theme).background }}
        />

        {/* In-Terminal Connecting Overlay (Scoped strictly inside terminal container) */}
        {statusText === 'connecting' && (
          <div className="absolute inset-0 bg-[#0B0F1A] flex flex-col items-center justify-center p-6 z-20 pointer-events-auto animate-in fade-in duration-150 select-none">
            <div className="w-full max-w-md space-y-6">
              {/* Top Row: OS Icon + Host Info + Show logs */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800/80 flex items-center justify-center shrink-0 shadow-inner">
                    <OsDistroIcon
                      distro={isLocalHost ? 'local' : host?.osDistro || 'linux'}
                      size={28}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{hostName}</p>
                    <p className="text-xs font-mono text-slate-400 truncate mt-0.5">
                      {host && !isLocalHost
                        ? `SSH ${host.hostname}:${host.port}`
                        : 'Local Shell Session'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowLogs((v) => !v);
                  }}
                  className="px-3.5 py-2 bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/60 transition-colors cursor-pointer shrink-0"
                >
                  {showLogs ? 'Hide logs' : 'Show logs'}
                </button>
              </div>

              {/* Middle Row: Progress Track */}
              <div className="flex items-center w-full py-1">
                <div className="relative w-9 h-9 rounded-full bg-blue-600/15 flex items-center justify-center shrink-0">
                  <div className="absolute inset-0 rounded-full border-2 border-blue-500/20 border-t-blue-500 animate-spin" />
                  <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                    <Plug className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div className="flex-1 h-[2px] bg-slate-700/80 relative overflow-hidden">
                  <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-blue-400 to-transparent animate-pulse" />
                </div>

                <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 text-[10px] font-mono font-bold shrink-0">
                  &gt;_
                </div>
              </div>

              {/* Expandable Connection Logs */}
              {showLogs && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 max-h-36 overflow-y-auto font-mono text-[11px] text-slate-300 space-y-1 select-text">
                  {connLogs.map((line, idx) => (
                    <div key={idx} className="break-all">
                      {line}
                    </div>
                  ))}
                  <div className="text-slate-500 animate-pulse">Waiting for remote SSH handshake...</div>
                </div>
              )}

              {/* Bottom-Left Close Button */}
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closePane(paneId);
                  }}
                  className="px-4 py-2 bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/60 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Fingerprint Changed Stepper Recovery Screen (Before Connecting / Renew Key) */}
        {statusText === 'disconnected' && !isLocalHost && host && fingerprintMismatch && !dismissedError && (
          <div className="absolute inset-0 bg-[#0B0F1A] flex items-center justify-center p-6 z-20 overflow-y-auto animate-in fade-in duration-150">
            <div className="w-full max-w-md bg-slate-900/95 border border-amber-500/40 rounded-2xl p-6 shadow-2xl space-y-5 text-left">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                    <OsDistroIcon distro={host.osDistro || 'linux'} size={24} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">{fingerprintMismatch.hostname}</h3>
                    <p className="text-[11px] font-mono text-slate-400">
                      SSH {fingerprintMismatch.hostname}:{fingerprintMismatch.port}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLogs((v) => !v)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium rounded-lg border border-slate-700/60 cursor-pointer"
                >
                  {showLogs ? 'Hide logs' : 'Show logs'}
                </button>
              </div>

              {/* 3-Step Visual Stepper: Socket -> Fingerprint -> Shell */}
              <div className="flex items-center justify-between px-2 py-1">
                <div className="w-7 h-7 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">
                  1
                </div>
                <div className="flex-1 h-0.5 bg-blue-500 mx-2" />
                <div className="w-7 h-7 rounded-full bg-amber-500 ring-4 ring-amber-500/20 flex items-center justify-center text-slate-950 text-xs font-bold">
                  2
                </div>
                <div className="flex-1 h-0.5 bg-slate-700 mx-2" />
                <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500 text-xs font-bold">
                  3
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-bold text-rose-400">
                  The fingerprint for {fingerprintMismatch.hostname} has changed
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Server mungkin baru di-reset/reinstall atau menggunakan kunci host baru ({fingerprintMismatch.keyType}).
                </p>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] space-y-1">
                  <div className="text-slate-400">New {fingerprintMismatch.keyType} Fingerprint:</div>
                  <div className="text-emerald-400 break-all">{fingerprintMismatch.actualFingerprint}</div>
                </div>
              </div>

              {showLogs && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 max-h-28 overflow-y-auto font-mono text-[11px] text-slate-300 space-y-1 select-text">
                  {connLogs.map((line, idx) => (
                    <div key={idx} className="break-all">
                      {line}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleTrustHostKey}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors shadow-sm cursor-pointer"
                >
                  Renew Key &amp; Connect
                </button>
                <button
                  type="button"
                  onClick={() => closePane(paneId)}
                  className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* In-Terminal Local Shell Error Overlay */}
        {statusText === 'disconnected' && isLocalHost && lastError && !dismissedError && (
          <div className="absolute inset-0 bg-[#0B0F1A] flex items-center justify-center p-6 z-20 animate-in fade-in duration-150">
            <div className="w-full max-w-md bg-slate-900/95 border border-rose-500/40 rounded-2xl p-5 shadow-2xl space-y-4 text-left">
              <div className="flex items-start justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-950 border border-rose-500/40 flex items-center justify-center shrink-0">
                    <OsDistroIcon distro="local" size={24} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Local Shell Failed to Start</h3>
                    <p className="text-[11px] font-mono text-slate-400">Workstation PTY Error</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedError(true)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-mono break-words">
                {lastError}
              </div>
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setLastError(null);
                    setDismissedError(false);
                    setReconnectNonce((n) => n + 1);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  Retry Local Shell
                </button>
                <button
                  type="button"
                  onClick={() => closePane(paneId)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* In-Terminal Disconnected / Inline Credential Retry Card (Same Seamless Container) */}
        {statusText === 'disconnected' && !isLocalHost && host && !fingerprintMismatch && !dismissedError && (
          <div className="absolute inset-0 bg-[#0B0F1A] flex items-center justify-center p-6 z-20 overflow-y-auto animate-in fade-in duration-150">
            <form
              onSubmit={handleRetryAndSave}
              className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 text-left"
            >
              <div className="flex items-start justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-950 border border-rose-500/40 flex items-center justify-center shrink-0 relative">
                    <OsDistroIcon distro={host.osDistro || 'linux'} size={24} />
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-rose-500 flex items-center justify-center text-white">
                      <AlertCircle className="w-2.5 h-2.5" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">
                      {hostName} &bull; Connection Failed
                    </h3>
                    <p className="text-[11px] font-mono text-slate-400 truncate">
                      SSH {host.hostname}:{host.port}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowLogs((v) => !v)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium rounded-lg border border-slate-700/60 transition-colors cursor-pointer"
                  >
                    {showLogs ? 'Hide logs' : 'Show logs'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedError(true)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Dismiss & View Terminal Buffer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Error Message Box */}
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-mono break-words">
                {lastError || 'Authentication failed (Wrong Password / SSH Key) or connection refused.'}
              </div>

              {showLogs && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 max-h-32 overflow-y-auto font-mono text-[11px] text-slate-300 space-y-1 select-text">
                  {connLogs.map((line, idx) => (
                    <div key={idx} className="break-all">
                      {line}
                    </div>
                  ))}
                </div>
              )}

              {/* Credentials Fields */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-medium text-slate-300 block mb-1">
                      Username
                    </label>
                    <input
                      type="text"
                      value={retryUsername}
                      onChange={(e) => setRetryUsername(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-300 block mb-1">
                      Port
                    </label>
                    <input
                      type="number"
                      value={retryPort}
                      onChange={(e) => setRetryPort(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-300 block mb-1">
                    Password / Passphrase
                  </label>
                  <div className="relative">
                    <input
                      type={showRetryPassword ? 'text' : 'password'}
                      value={retryPassword}
                      onChange={(e) => setRetryPassword(e.target.value)}
                      placeholder="Enter new or corrected password..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 pr-9 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRetryPassword(!showRetryPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showRetryPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-300 block mb-1">
                    Or Select SSH Key
                  </label>
                  <select
                    value={retryKeyId}
                    onChange={(e) => setRetryKeyId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">None (Use Password Authentication)</option>
                    {keys.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name} ({k.keyType})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => closePane(paneId)}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-xs font-medium transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => openDrawer('config', host)}
                    className="flex items-center space-x-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Host / Add Key</span>
                  </button>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setDismissedError(true)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors cursor-pointer"
                  >
                    View Terminal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingRetry}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingRetry ? 'Saving & Retrying...' : 'Retry & Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Known Host Verification Dialog */}
        {knownHostPrompt && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-30 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-2xl p-5 shadow-2xl space-y-4 text-left">
              <div className="flex items-center space-x-3 pb-3 border-b border-slate-800">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Unknown Host Key Fingerprint (Anti-MITM)
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400">
                    {knownHostPrompt.hostname}:{knownHostPrompt.port}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                The authenticity of host <span className="text-white font-mono font-semibold">{knownHostPrompt.hostname}</span> can&apos;t be established automatically.
              </p>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-xs">
                <div className="text-slate-400 text-[10px]">HOST KEY FINGERPRINT</div>
                <div className="text-amber-400 break-all">{knownHostPrompt.fingerprint}</div>
                <div className="text-slate-500 text-[10px]">{knownHostPrompt.keyType} Key</div>
              </div>

              <p className="text-[11px] text-slate-400">
                Are you sure you want to continue connecting and trust this server key in your SQLite Vault?
              </p>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setKnownHostPrompt(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors cursor-pointer"
                >
                  Abort Connection
                </button>
                <button
                  type="button"
                  onClick={handleTrustHostKey}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors shadow-sm cursor-pointer"
                >
                  Trust & Save Host Key
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Floating Link Hover Tooltip */}
        {hoveredLinkBadge && (
          <div className="absolute bottom-3 left-3 bg-slate-900/95 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] px-2.5 py-1 rounded-lg shadow-xl backdrop-blur-sm pointer-events-none z-30 flex items-center space-x-1.5 max-w-[75%] truncate">
            <ExternalLink className="w-3 h-3 shrink-0 text-emerald-400" />
            <span className="truncate">{hoveredLinkBadge}</span>
            <span className="text-slate-400 font-sans text-[10px] shrink-0">(Click to open)</span>
          </div>
        )}

        {/* Floating Zoom HUD Indicator */}
        {zoomFeedback && (
          <div className="absolute bottom-4 right-4 bg-slate-900/90 border border-emerald-500/40 text-emerald-400 font-mono text-xs px-3 py-1.5 rounded-lg shadow-xl backdrop-blur-sm pointer-events-none z-30 animate-in fade-in zoom-in-95 duration-100 flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Terminal Zoom: {zoomFeedback}</span>
          </div>
        )}

        {/* Floating In-Terminal Search HUD Bar (Ctrl+Shift+F) */}
        {searchOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-3 right-4 z-40 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl shadow-2xl p-1.5 flex items-center space-x-2 text-xs animate-in fade-in slide-in-from-top-2 duration-150 select-none"
          >
            <div className="flex items-center space-x-1.5 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 focus-within:border-emerald-500">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (searchAddonRef.current && e.target.value) {
                    searchAddonRef.current.findNext(e.target.value, {
                      caseSensitive: searchMatchCase,
                      incremental: true,
                    });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (e.shiftKey) {
                      searchAddonRef.current?.findPrevious(searchQuery, { caseSensitive: searchMatchCase });
                    } else {
                      searchAddonRef.current?.findNext(searchQuery, { caseSensitive: searchMatchCase });
                    }
                  } else if (e.key === 'Escape') {
                    setSearchOpen(false);
                  }
                }}
                placeholder="Find in terminal..."
                className="bg-transparent text-white placeholder-slate-500 text-xs font-mono focus:outline-none w-36 sm:w-48"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const nextCase = !searchMatchCase;
                setSearchMatchCase(nextCase);
                if (searchQuery && searchAddonRef.current) {
                  searchAddonRef.current.findNext(searchQuery, { caseSensitive: nextCase });
                }
              }}
              className={`px-1.5 py-1 rounded text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                searchMatchCase
                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
              }`}
              title="Match Case (Aa)"
            >
              Aa
            </button>

            <button
              type="button"
              onClick={() => searchAddonRef.current?.findPrevious(searchQuery, { caseSensitive: searchMatchCase })}
              className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
              title="Previous Match (Shift+Enter)"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => searchAddonRef.current?.findNext(searchQuery, { caseSensitive: searchMatchCase })}
              className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
              title="Next Match (Enter)"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-[1px] bg-slate-800" />

            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Custom BDS Context Menu (Right-Click) */}
        {contextMenuPos && (
          <div
            style={{
              position: 'fixed',
              left: `${Math.min(contextMenuPos.x, window.innerWidth - 230)}px`,
              top: `${Math.min(contextMenuPos.y, window.innerHeight - 380)}px`,
            }}
            onClick={(e) => e.stopPropagation()}
            className="z-50 min-w-[215px] bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-xl shadow-2xl p-1 text-xs select-none animate-in fade-in zoom-in-95 duration-100 text-slate-200"
          >
            {contextMenuPos.linkUrl && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    TauriIpcService.openExternalUrl(contextMenuPos.linkUrl!).catch(() => {});
                    setContextMenuPos(null);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-emerald-300 hover:text-white hover:bg-emerald-500/20 transition-colors text-left cursor-pointer font-medium"
                >
                  <span className="flex items-center space-x-2 truncate">
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Open Link in Browser</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    TauriIpcService.writeClipboardText(contextMenuPos.linkUrl!).catch(() => {});
                    setContextMenuPos(null);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
                >
                  <span className="flex items-center space-x-2">
                    <Link2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copy Link Address</span>
                  </span>
                </button>
                <div className="h-[1px] bg-slate-800 my-1 mx-1.5" />
              </>
            )}
            <button
              type="button"
              onClick={() => {
                const sel = termRef.current?.getSelection();
                if (sel) TauriIpcService.writeClipboardText(sel).catch(() => {});
                setContextMenuPos(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy</span>
              </span>
              <kbd className="text-[10px] text-slate-500 font-mono">Ctrl+Shift+C</kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                TauriIpcService.readClipboardText()
                  .then((text) => {
                    if (text && termRef.current) termRef.current.paste(text);
                  })
                  .catch(() => {});
                setContextMenuPos(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <ClipboardPaste className="w-3.5 h-3.5 text-slate-400" />
                <span>Paste</span>
              </span>
              <kbd className="text-[10px] text-slate-500 font-mono">Ctrl+Shift+V</kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                termRef.current?.selectAll();
                setContextMenuPos(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <CheckSquare className="w-3.5 h-3.5 text-slate-400" />
                <span>Select All</span>
              </span>
              <kbd className="text-[10px] text-slate-500 font-mono">Ctrl+A</kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                const sel = termRef.current?.getSelection();
                if (sel) {
                  TauriIpcService.writeClipboardText(`\`\`\`bash\n${sel}\n\`\`\``).catch(() => {});
                }
                setContextMenuPos(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <FileCode className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy as Markdown</span>
              </span>
              <kbd className="text-[10px] text-slate-500 font-mono">```bash</kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                if (termRef.current) {
                  const buffer = termRef.current.buffer.active;
                  let fullText = '';
                  for (let i = 0; i < buffer.length; i++) {
                    const line = buffer.getLine(i);
                    if (line) fullText += line.translateToString(true) + '\n';
                  }
                  const blob = new Blob([fullText.trimEnd()], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${hostName.toLowerCase().replace(/\s+/g, '-')}-session-${new Date().toISOString().replace(/[:.]/g, '-')}.log`;
                  a.click();
                  URL.revokeObjectURL(url);
                }
                setContextMenuPos(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>Export Buffer to .log</span>
              </span>
              <kbd className="text-[10px] text-slate-500 font-mono">.log</kbd>
            </button>

            <div className="h-[1px] bg-slate-800 my-1 mx-1.5" />

            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                setContextMenuPos(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <span>Find in Terminal...</span>
              </span>
              <kbd className="text-[10px] text-slate-500 font-mono">Ctrl+Shift+F</kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                termRef.current?.clear();
                setContextMenuPos(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <Eraser className="w-3.5 h-3.5 text-slate-400" />
                <span>Clear Scrollback</span>
              </span>
              <kbd className="text-[10px] text-slate-500 font-mono">Ctrl+L</kbd>
            </button>

            <div className="h-[1px] bg-slate-800 my-1 mx-1.5" />

            <button
              type="button"
              onClick={() => {
                splitPane(paneId, 'vertical');
                setContextMenuPos(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <Columns className="w-3.5 h-3.5 text-slate-400" />
                <span>Split Vertically</span>
              </span>
              <kbd className="text-[10px] text-slate-500 font-mono">Alt+Shift+D</kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                splitPane(paneId, 'horizontal');
                setContextMenuPos(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center space-x-2">
                <Rows className="w-3.5 h-3.5 text-slate-400" />
                <span>Split Horizontally</span>
              </span>
              <kbd className="text-[10px] text-slate-500 font-mono">Alt+Shift+H</kbd>
            </button>

            <div className="h-[1px] bg-slate-800 my-1 mx-1.5" />

            <button
              type="button"
              onClick={() => {
                handleReconnect();
                setContextMenuPos(null);
              }}
              className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors text-left cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reconnect Session</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
