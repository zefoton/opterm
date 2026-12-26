import React, { useState, useEffect, useRef } from 'react';
import {
  FolderSync,
  Folder,
  File,
  Trash2,
  Edit2,
  RefreshCw,
  FolderPlus,
  ArrowRight,
  ArrowLeft,
  Shield,
  Copy,
  Upload,
  AlertCircle,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { SftpItem, SftpProgressPayload } from '../../types';
import { ServerSelectDropdown } from '../common/ServerSelectDropdown';

export const SftpManager: React.FC = () => {
  const { hosts, selectedSftpHostId, setSelectedSftpHostId } = useAppStore();

  // Source IDs: 'local' for Local Workstation, or a host.id for Remote SSH Server
  const [leftSourceId, setLeftSourceId] = useState<string>('local');
  const [rightSourceId, setRightSourceId] = useState<string>(
    selectedSftpHostId || hosts[0]?.id || 'local'
  );

  // Left Pane State
  const [leftPath, setLeftPath] = useState<string>('C:\\');
  const [leftItems, setLeftItems] = useState<SftpItem[]>([]);
  const [leftLoading, setLeftLoading] = useState<boolean>(false);
  const [leftError, setLeftError] = useState<string | null>(null);
  const [selectedLeftItem, setSelectedLeftItem] = useState<SftpItem | null>(null);

  // Right Pane State
  const [rightPath, setRightPath] = useState<string>('');
  const [rightItems, setRightItems] = useState<SftpItem[]>([]);
  const [rightLoading, setRightLoading] = useState<boolean>(false);
  const [rightError, setRightError] = useState<string | null>(null);
  const [selectedRightItem, setSelectedRightItem] = useState<SftpItem | null>(null);

  // Transfer & Progress State
  const [transferStatus, setTransferStatus] = useState<string | null>(null);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [realtimeProgress, setRealtimeProgress] = useState<SftpProgressPayload | null>(null);

  // Native File Upload Inputs
  const leftFileInputRef = useRef<HTMLInputElement>(null);
  const rightFileInputRef = useRef<HTMLInputElement>(null);

  // Modals State
  const [newFolderTarget, setNewFolderTarget] = useState<'left' | 'right' | null>(null);
  const [newFolderName, setNewFolderName] = useState('');

  const [renamingTarget, setRenamingTarget] = useState<{
    pane: 'left' | 'right';
    item: SftpItem;
  } | null>(null);
  const [newName, setNewName] = useState('');

  const [chmodTarget, setChmodTarget] = useState<{
    pane: 'left' | 'right';
    item: SftpItem;
  } | null>(null);
  const [chmodMode, setChmodMode] = useState('0755');

  // Custom Context Menu State
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    pane: 'left' | 'right';
    item: SftpItem;
  } | null>(null);

  // Custom Delete Confirmation State (No native browser popups)
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<{
    pane: 'left' | 'right';
    item: SftpItem;
  } | null>(null);

  // Sync external selectedSftpHostId into right pane
  useEffect(() => {
    if (selectedSftpHostId && selectedSftpHostId !== rightSourceId) {
      setRightSourceId(selectedSftpHostId);
    } else if (!selectedSftpHostId && hosts.length > 0 && rightSourceId === 'local') {
      setRightSourceId(hosts[0].id);
    }
  }, [selectedSftpHostId, hosts]);

  // Listen to real-time SFTP progress events from backend
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    TauriIpcService.listenSftpProgress((payload) => {
      setRealtimeProgress(payload);
      if (payload.status === 'completed' || payload.status === 'error') {
        setTimeout(() => {
          setRealtimeProgress((curr) => (curr?.transferId === payload.transferId ? null : curr));
        }, 3000);
      }
    }).then((fn) => {
      unlisten = fn;
    });

    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  // Helper to load any pane (local or remote server)
  const loadPaneDirectory = async (
    pane: 'left' | 'right',
    sourceId: string,
    targetPath?: string
  ) => {
    const setLoading = pane === 'left' ? setLeftLoading : setRightLoading;
    const setError = pane === 'left' ? setLeftError : setRightError;
    const setItems = pane === 'left' ? setLeftItems : setRightItems;
    const setPath = pane === 'left' ? setLeftPath : setRightPath;
    const setSelected = pane === 'left' ? setSelectedLeftItem : setSelectedRightItem;

    try {
      setLoading(true);
      setError(null);

      if (sourceId === 'local') {
        let resolvedPath = targetPath;
        if (!resolvedPath) {
          resolvedPath = await TauriIpcService.localFsGetDefaultPath();
        }
        const list = await TauriIpcService.localFsList(resolvedPath);
        setItems(list);
        setPath(resolvedPath);
        setSelected(null);
      } else {
        const host = hosts.find((h) => h.id === sourceId);
        if (!host) {
          setItems([]);
          setError('Select a saved SSH server first.');
          return;
        }
        const defaultRemote =
          host.username === 'root' ? '/root' : `/home/${host.username}`;
        const resolvedPath = targetPath || defaultRemote;
        const list = await TauriIpcService.sftpList(sourceId, resolvedPath);
        setItems(list);
        setPath(resolvedPath);
        setSelected(null);
      }
    } catch (e: any) {
      setError(typeof e === 'string' ? e : e?.message || 'Failed to list directory');
    } finally {
      setLoading(false);
    }
  };

  // Initial load for Left Pane when leftSourceId changes
  useEffect(() => {
    loadPaneDirectory('left', leftSourceId);
  }, [leftSourceId]);

  // Initial load for Right Pane when rightSourceId changes
  useEffect(() => {
    loadPaneDirectory('right', rightSourceId);
  }, [rightSourceId]);

  // Navigate Up Directory
  const handleNavigateUp = (pane: 'left' | 'right') => {
    const sourceId = pane === 'left' ? leftSourceId : rightSourceId;
    const currentPath = pane === 'left' ? leftPath : rightPath;

    if (sourceId === 'local') {
      const isWindows = currentPath.includes('\\');
      const separator = isWindows ? '\\' : '/';
      const parts = currentPath.split(separator).filter(Boolean);
      if (parts.length > 1) {
        parts.pop();
        const parent = isWindows
          ? parts.length === 1 && parts[0].endsWith(':')
            ? `${parts[0]}\\`
            : parts.join('\\')
          : '/' + parts.join('/');
        loadPaneDirectory(pane, sourceId, parent);
      }
    } else {
      const trimmed = currentPath.replace(/\/+$/, '');
      const lastSlash = trimmed.lastIndexOf('/');
      const parent = lastSlash <= 0 ? '/' : trimmed.substring(0, lastSlash);
      loadPaneDirectory(pane, sourceId, parent);
    }
  };

  const joinPath = (sourceId: string, dirPath: string, fileName: string) => {
    if (sourceId === 'local' && dirPath.includes('\\')) {
      return `${dirPath.replace(/\\+$/, '')}\\${fileName}`;
    }
    return `${dirPath.replace(/\/+$/, '')}/${fileName}`;
  };

  // Transfer Left -> Right (Supports Local -> Remote, Remote -> Local, Remote A -> Remote B, Local -> Local)
  const handleTransferLeftToRight = async (itemOverride?: SftpItem) => {
    const item = itemOverride || selectedLeftItem;
    if (!item || item.isDir) return;

    try {
      setTransferError(null);
      setTransferStatus(`Transferring "${item.name}" → Right Pane...`);
      const dstFullPath = joinPath(rightSourceId, rightPath, item.name);
      await TauriIpcService.sftpTransferFile(leftSourceId, item.path, rightSourceId, dstFullPath);
      setTransferStatus(null);
      await loadPaneDirectory('right', rightSourceId, rightPath);
    } catch (e: any) {
      setTransferStatus(null);
      setTransferError(typeof e === 'string' ? e : e?.message || 'Transfer failed');
    }
  };

  // Transfer Right -> Left (Supports Remote -> Local, Local -> Remote, Remote B -> Remote A, Local -> Local)
  const handleTransferRightToLeft = async (itemOverride?: SftpItem) => {
    const item = itemOverride || selectedRightItem;
    if (!item || item.isDir) return;

    try {
      setTransferError(null);
      setTransferStatus(`Transferring "${item.name}" → Left Pane...`);
      const dstFullPath = joinPath(leftSourceId, leftPath, item.name);
      await TauriIpcService.sftpTransferFile(rightSourceId, item.path, leftSourceId, dstFullPath);
      setTransferStatus(null);
      await loadPaneDirectory('left', leftSourceId, leftPath);
    } catch (e: any) {
      setTransferStatus(null);
      setTransferError(typeof e === 'string' ? e : e?.message || 'Transfer failed');
    }
  };

  // Native File Picker Upload into Either Pane
  const handleNativeFileUpload = async (
    pane: 'left' | 'right',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const sourceId = pane === 'left' ? leftSourceId : rightSourceId;
    const currentPath = pane === 'left' ? leftPath : rightPath;

    try {
      setTransferError(null);
      setTransferStatus(`Uploading "${file.name}"...`);

      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Content = btoa(binary);
      const targetFullPath = joinPath(sourceId, currentPath, file.name);

      if (sourceId !== 'local') {
        await TauriIpcService.sftpUploadFile(sourceId, targetFullPath, base64Content);
      }
      setTransferStatus(null);
      await loadPaneDirectory(pane, sourceId, currentPath);
    } catch (err: any) {
      setTransferStatus(null);
      setTransferError(typeof err === 'string' ? err : err?.message || 'Upload failed');
    } finally {
      e.target.value = '';
    }
  };

  // Delete Action (Custom Non-blocking Popover Modal)
  const handleDelete = (pane: 'left' | 'right', item: SftpItem) => {
    setDeleteConfirmTarget({ pane, item });
    setContextMenu(null);
  };

  const confirmDelete = async () => {
    if (!deleteConfirmTarget) return;
    const { pane, item } = deleteConfirmTarget;
    const sourceId = pane === 'left' ? leftSourceId : rightSourceId;
    const currentPath = pane === 'left' ? leftPath : rightPath;

    try {
      setTransferError(null);
      if (sourceId === 'local') {
        await TauriIpcService.localFsDelete(item.path, item.isDir);
      } else {
        await TauriIpcService.sftpDeleteEntry(sourceId, item.path, item.isDir);
      }
      await loadPaneDirectory(pane, sourceId, currentPath);
    } catch (e: any) {
      setTransferError(typeof e === 'string' ? e : e?.message || 'Delete failed');
    } finally {
      setDeleteConfirmTarget(null);
    }
  };

  // Rename Action
  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingTarget || !newName.trim()) return;

    const { pane, item } = renamingTarget;
    const sourceId = pane === 'left' ? leftSourceId : rightSourceId;
    const currentPath = pane === 'left' ? leftPath : rightPath;

    try {
      setTransferError(null);
      if (sourceId === 'local') {
        const isWin = item.path.includes('\\');
        const sep = isWin ? '\\' : '/';
        const parts = item.path.split(sep);
        parts[parts.length - 1] = newName.trim();
        const newTargetPath = parts.join(sep);
        await TauriIpcService.localFsRename(item.path, newTargetPath);
      } else {
        const parent = item.path.substring(0, item.path.lastIndexOf('/')) || '/';
        const newTargetPath = `${parent.replace(/\/+$/, '')}/${newName.trim()}`;
        await TauriIpcService.sftpRenameEntry(sourceId, item.path, newTargetPath);
      }
      await loadPaneDirectory(pane, sourceId, currentPath);
    } catch (err: any) {
      setTransferError(typeof err === 'string' ? err : err?.message || 'Rename failed');
    }

    setRenamingTarget(null);
    setNewName('');
  };

  // Create Folder Action
  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderTarget || !newFolderName.trim()) return;

    const sourceId = newFolderTarget === 'left' ? leftSourceId : rightSourceId;
    const currentPath = newFolderTarget === 'left' ? leftPath : rightPath;
    const fullPath = joinPath(sourceId, currentPath, newFolderName.trim());

    try {
      setTransferError(null);
      if (sourceId === 'local') {
        await TauriIpcService.localFsCreateDir(fullPath);
      } else {
        await TauriIpcService.sftpCreateDir(sourceId, fullPath);
      }
      await loadPaneDirectory(newFolderTarget, sourceId, currentPath);
    } catch (err: any) {
      setTransferError(typeof err === 'string' ? err : err?.message || 'Create folder failed');
    }

    setNewFolderTarget(null);
    setNewFolderName('');
  };

  // Chmod Action
  const handleChmodSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chmodTarget || !chmodMode.trim()) return;

    const { pane, item } = chmodTarget;
    const sourceId = pane === 'left' ? leftSourceId : rightSourceId;
    const currentPath = pane === 'left' ? leftPath : rightPath;

    if (sourceId !== 'local') {
      try {
        setTransferError(null);
        await TauriIpcService.sftpChmod(sourceId, item.path, chmodMode.trim());
        await loadPaneDirectory(pane, sourceId, currentPath);
      } catch (err: any) {
        setTransferError(typeof err === 'string' ? err : err?.message || 'chmod failed');
      }
    }
    setChmodTarget(null);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const renderPane = (pane: 'left' | 'right') => {
    const isLeft = pane === 'left';
    const sourceId = isLeft ? leftSourceId : rightSourceId;
    const setSourceId = isLeft
      ? setLeftSourceId
      : (val: string) => {
          setRightSourceId(val);
          if (val !== 'local') setSelectedSftpHostId(val);
        };
    const path = isLeft ? leftPath : rightPath;
    const setPath = isLeft ? setLeftPath : setRightPath;
    const items = isLeft ? leftItems : rightItems;
    const loading = isLeft ? leftLoading : rightLoading;
    const error = isLeft ? leftError : rightError;
    const selectedItem = isLeft ? selectedLeftItem : selectedRightItem;
    const setSelectedItem = isLeft ? setSelectedLeftItem : setSelectedRightItem;
    const isLocal = sourceId === 'local';
    const fileInputRef = isLeft ? leftFileInputRef : rightFileInputRef;

    return (
      <div className="flex-1 flex flex-col bg-slate-900/40 border border-slate-800 rounded-xl overflow-hidden min-w-0">
        {/* Pane Header with Source Selector (Local or Any Saved SSH Server) */}
        <div className="px-3 py-2 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center min-w-0 flex-1">
            <ServerSelectDropdown
              hosts={hosts}
              selectedHostId={sourceId}
              includeLocalOption={true}
              onSelectLocal={() => setSourceId('local')}
              onSelectHost={(h) => setSourceId(h.id)}
              placeholder="Select Source..."
              className="flex-1 min-w-0"
              buttonClassName="w-full"
              compact={true}
            />
          </div>

          <div className="flex items-center space-x-1 shrink-0">
            {!isLocal && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => handleNativeFileUpload(pane, e)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1 hover:text-emerald-400 hover:bg-slate-800 rounded text-slate-400 transition-colors"
                  title="Upload File from Computer"
                >
                  <Upload size={13} />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setNewFolderTarget(pane)}
              className="p-1 hover:text-white hover:bg-slate-800 rounded text-slate-400 transition-colors"
              title="New Folder"
            >
              <FolderPlus size={13} />
            </button>
            <button
              type="button"
              onClick={() => loadPaneDirectory(pane, sourceId, path)}
              className="p-1 hover:text-white hover:bg-slate-800 rounded text-slate-400 transition-colors"
              title="Refresh Directory"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin text-emerald-400' : ''} />
            </button>
          </div>
        </div>

        {/* Path Navigation Bar */}
        <div className="px-3 py-1.5 bg-slate-900/80 border-b border-slate-800 flex items-center space-x-1.5 text-xs">
          <button
            type="button"
            onClick={() => handleNavigateUp(pane)}
            className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 font-mono text-[11px]"
            title="Parent Directory"
          >
            ..
          </button>
          <input
            type="text"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadPaneDirectory(pane, sourceId, path)}
            className="flex-1 bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-slate-200 font-mono text-[11px] focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Error Banner */}
        {error && (
          <div className="px-3 py-2 bg-rose-500/10 border-b border-rose-500/20 text-rose-400 text-[11px] flex items-center space-x-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{error}</span>
          </div>
        )}

        {/* File Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/70 border-b border-slate-800 text-slate-400 sticky top-0 z-10 text-[11px]">
              <tr>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium w-20">Size</th>
                <th className="px-3 py-2 font-medium w-24">Perms</th>
                <th className="px-3 py-2 font-medium w-28 hidden lg:table-cell">Modified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {items.length === 0 && !loading ? (
                <tr>
                  <td colSpan={4} className="px-3 py-8 text-center text-slate-500 text-xs">
                    Directory is empty or not connected.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.path}
                    onClick={() => setSelectedItem(item)}
                    onDoubleClick={() =>
                      item.isDir && loadPaneDirectory(pane, sourceId, item.path)
                    }
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setSelectedItem(item);
                      setContextMenu({ x: e.clientX, y: e.clientY, pane, item });
                    }}
                    className={`cursor-pointer transition-colors ${
                      selectedItem?.path === item.path
                        ? isLocal
                          ? 'bg-sky-500/20 text-white'
                          : 'bg-emerald-500/20 text-white'
                        : 'hover:bg-slate-800/40 text-slate-300'
                    }`}
                  >
                    <td className="px-3 py-1.5 flex items-center space-x-2 truncate">
                      {item.isDir ? (
                        <Folder
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isLocal ? 'text-sky-400' : 'text-emerald-400'
                          }`}
                        />
                      ) : (
                        <File className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate">{item.name}</span>
                    </td>
                    <td className="px-3 py-1.5 text-slate-400 font-mono text-[11px]">
                      {item.isDir ? '-' : formatSize(item.size)}
                    </td>
                    <td className="px-3 py-1.5 text-emerald-400/80 font-mono text-[10px]">
                      {item.permissions}
                    </td>
                    <td className="px-3 py-1.5 text-slate-500 text-[10px] hidden lg:table-cell truncate">
                      {item.modified}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div
      onClick={() => setContextMenu(null)}
      className="flex-1 flex flex-col h-full bg-slate-950 p-4 select-none overflow-hidden"
    >
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80 shrink-0">
        <div>
          <h1 className="text-lg font-bold text-white tracking-tight flex items-center space-x-2">
            <FolderSync className="w-5 h-5 text-emerald-400" />
            <span>Dual-Pane SFTP & Server-to-Server File Manager</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Transfer files between <span className="text-sky-400">Local ↔ Remote Server</span> or directly between <span className="text-emerald-400">Server A ↔ Server B</span>.
          </p>
        </div>
      </div>

      {/* Real-time SFTP Progress Bar Banner */}
      {realtimeProgress && (
        <div className="my-2 p-2.5 bg-slate-900 border border-emerald-500/40 rounded-xl shadow-lg shrink-0">
          <div className="flex items-center justify-between text-xs mb-1.5 font-mono">
            <div className="flex items-center space-x-2 truncate">
              <span className={`w-2 h-2 rounded-full ${realtimeProgress.status === 'completed' ? 'bg-emerald-400' : realtimeProgress.status === 'error' ? 'bg-rose-500' : 'bg-emerald-400 animate-pulse'}`} />
              <span className="font-semibold text-white capitalize">{realtimeProgress.status}:</span>
              <span className="text-emerald-300 truncate">{realtimeProgress.fileName}</span>
            </div>
            <div className="flex items-center space-x-2 text-slate-400 shrink-0">
              <span>{formatSize(realtimeProgress.bytesTransferred)} / {formatSize(realtimeProgress.totalBytes)}</span>
              <span className="text-emerald-400 font-bold">{realtimeProgress.percentage}%</span>
            </div>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${realtimeProgress.status === 'error' ? 'bg-rose-500' : 'bg-emerald-400'}`}
              style={{ width: `${Math.min(100, Math.max(0, realtimeProgress.percentage))}%` }}
            />
          </div>
        </div>
      )}

      {/* Transfer Notice / Error Banner */}
      {transferStatus && (
        <div className="my-2 p-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-300 font-mono flex items-center space-x-2 animate-pulse shrink-0">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          <span>{transferStatus}</span>
        </div>
      )}

      {transferError && (
        <div className="my-2 p-2 bg-rose-500/10 border border-rose-500/30 rounded-lg text-xs text-rose-300 font-mono flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>{transferError}</span>
          </div>
          <button
            type="button"
            onClick={() => setTransferError(null)}
            className="text-[10px] underline hover:text-white ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Dual Pane Layout */}
      <div className="flex-1 flex flex-col md:flex-row gap-3 pt-3 min-h-0 overflow-hidden">
        {/* LEFT PANE */}
        {renderPane('left')}

        {/* CENTER TRANSFER TOOLBAR */}
        <div className="flex md:flex-col items-center justify-center gap-2 py-2 md:py-0 shrink-0">
          <button
            type="button"
            disabled={!selectedLeftItem || selectedLeftItem.isDir}
            onClick={() => handleTransferLeftToRight()}
            className="flex items-center space-x-1 px-3 py-2 bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-30 disabled:hover:bg-emerald-600/90 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
            title="Transfer Selected Left File to Right Pane"
          >
            <span className="hidden md:inline">Send</span>
            <ArrowRight size={13} />
          </button>
          <button
            type="button"
            disabled={!selectedRightItem || selectedRightItem.isDir}
            onClick={() => handleTransferRightToLeft()}
            className="flex items-center space-x-1 px-3 py-2 bg-sky-600/90 hover:bg-sky-500 disabled:opacity-30 disabled:hover:bg-sky-600/90 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
            title="Transfer Selected Right File to Left Pane"
          >
            <ArrowLeft size={13} />
            <span className="hidden md:inline">Receive</span>
          </button>
        </div>

        {/* RIGHT PANE */}
        {renderPane('right')}
      </div>

      {/* CUSTOM RIGHT-CLICK CONTEXT MENU */}
      {contextMenu && (
        <div
          style={{ top: contextMenu.y, left: contextMenu.x }}
          className="fixed bg-slate-900 border border-slate-800 rounded-lg shadow-2xl py-1 z-50 text-xs w-52 animate-in fade-in zoom-in-95"
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.pane === 'left' ? (
            !contextMenu.item.isDir && (
              <button
                type="button"
                onClick={() => {
                  handleTransferLeftToRight(contextMenu.item);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-emerald-300 flex items-center space-x-2"
              >
                <ArrowRight size={13} />
                <span>Transfer to Right Pane</span>
              </button>
            )
          ) : (
            !contextMenu.item.isDir && (
              <button
                type="button"
                onClick={() => {
                  handleTransferRightToLeft(contextMenu.item);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-sky-300 flex items-center space-x-2"
              >
                <ArrowLeft size={13} />
                <span>Transfer to Left Pane</span>
              </button>
            )
          )}

          {((contextMenu.pane === 'left' && leftSourceId !== 'local') ||
            (contextMenu.pane === 'right' && rightSourceId !== 'local')) && (
            <button
              type="button"
              onClick={() => {
                setChmodTarget({ pane: contextMenu.pane, item: contextMenu.item });
                setChmodMode(contextMenu.item.permissions.startsWith('d') ? '0755' : '0644');
                setContextMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-amber-300 flex items-center space-x-2"
            >
              <Shield size={13} />
              <span>Change Permissions (chmod)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setRenamingTarget({ pane: contextMenu.pane, item: contextMenu.item });
              setNewName(contextMenu.item.name);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-slate-200 flex items-center space-x-2"
          >
            <Edit2 size={13} />
            <span>Rename</span>
          </button>

          <button
            type="button"
            onClick={() => {
              TauriIpcService.writeClipboardText(contextMenu.item.path).catch(() => {});
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 text-slate-200 flex items-center space-x-2"
          >
            <Copy size={13} />
            <span>Copy Full Path</span>
          </button>

          <div className="my-1 border-t border-slate-800" />

          <button
            type="button"
            onClick={() => handleDelete(contextMenu.pane, contextMenu.item)}
            className="w-full text-left px-3 py-1.5 hover:bg-rose-500/20 text-rose-400 flex items-center space-x-2"
          >
            <Trash2 size={13} />
            <span>Delete</span>
          </button>
        </div>
      )}

      {/* MODAL: NEW FOLDER */}
      {newFolderTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateFolderSubmit}
            className="bg-slate-900 border border-slate-800 rounded-xl p-5 w-full max-w-sm shadow-2xl"
          >
            <h3 className="text-sm font-bold text-white mb-3 flex items-center space-x-2">
              <FolderPlus className="w-4 h-4 text-emerald-400" />
              <span>Create New Folder ({newFolderTarget === 'left' ? 'Left Pane' : 'Right Pane'})</span>
            </h3>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. logs, backup, releases"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 mb-4 font-mono"
            />
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setNewFolderTarget(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: RENAME */}
      {renamingTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleRenameSubmit}
            className="bg-slate-900 border border-slate-800 rounded-xl p-5 w-full max-w-sm shadow-2xl"
          >
            <h3 className="text-sm font-bold text-white mb-3 flex items-center space-x-2">
              <Edit2 className="w-4 h-4 text-sky-400" />
              <span>Rename {renamingTarget.item.isDir ? 'Directory' : 'File'}</span>
            </h3>
            <input
              type="text"
              required
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500 mb-4 font-mono"
            />
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setRenamingTarget(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CHMOD */}
      {chmodTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleChmodSubmit}
            className="bg-slate-900 border border-slate-800 rounded-xl p-5 w-full max-w-sm shadow-2xl"
          >
            <h3 className="text-sm font-bold text-white mb-2 flex items-center space-x-2">
              <Shield className="w-4 h-4 text-amber-400" />
              <span>Change Permissions (chmod)</span>
            </h3>
            <p className="text-[11px] text-slate-400 mb-3 truncate">{chmodTarget.item.path}</p>
            <div className="mb-4">
              <label className="block text-[11px] text-slate-300 mb-1 font-mono">
                Octal Mode (e.g. 0755, 0644, 0700)
              </label>
              <input
                type="text"
                required
                autoFocus
                value={chmodMode}
                onChange={(e) => setChmodMode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-emerald-400 focus:outline-none focus:border-amber-500 font-mono text-center tracking-widest text-sm"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setChmodTarget(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold"
              >
                Apply (chmod)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: DELETE CONFIRMATION (Custom BDS Non-blocking Modal) */}
      {deleteConfirmTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-[#090D16] border border-slate-800 rounded-2xl p-5 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Delete {deleteConfirmTarget.item.isDir ? 'Folder' : 'File'}</h4>
                <p className="text-xs text-slate-400 truncate max-w-[220px]">
                  {deleteConfirmTarget.item.name}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Are you sure you want to permanently delete this {deleteConfirmTarget.item.isDir ? 'directory and all of its files' : 'file'}? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteConfirmTarget(null)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-md transition-colors cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
