import React, { useState } from 'react';
import {
  Code2,
  Plus,
  Play,
  Pencil,
  Trash2,
  Tag,
  Radio,
  Copy,
  Check,
  X,
  ClipboardPaste,
} from 'lucide-react';
import type { SnippetItem, TerminalPaneNode } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';

export const SnippetManager: React.FC = () => {
  const { snippets, saveSnippet, deleteSnippet, activePaneId, tabs, setCurrentView } =
    useAppStore();

  const [deleteConfirmSnippetId, setDeleteConfirmSnippetId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState<SnippetItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCommand, setFormCommand] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [broadcastNotice, setBroadcastNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleOpenAdd = () => {
    setEditingSnippet(null);
    setFormTitle('');
    setFormCommand('');
    setFormTags('system, ops');
    setFormDesc('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (snip: SnippetItem) => {
    setEditingSnippet(snip);
    setFormTitle(snip.title);
    setFormCommand(snip.command);
    setFormTags(snip.tags.join(', '));
    setFormDesc(snip.description || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const snippet: SnippetItem = {
      id: editingSnippet ? editingSnippet.id : `snip-${Date.now()}`,
      title: formTitle,
      command: formCommand,
      tags: formTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      description: formDesc || undefined,
    };

    await saveSnippet(snippet);
    setIsModalOpen(false);
  };

  const pasteIntoActivePane = async (cmd: string) => {
    if (!activePaneId) {
      setBroadcastNotice('Open a terminal session first before pasting a snippet.');
      setTimeout(() => setBroadcastNotice(null), 2500);
      return;
    }
    await TauriIpcService.writePty(activePaneId, cmd);
    setCurrentView('terminals');
  };

  const executeInActivePane = async (cmd: string) => {
    if (!activePaneId) {
      setBroadcastNotice('Open a terminal session first before running a snippet.');
      setTimeout(() => setBroadcastNotice(null), 2500);
      return;
    }
    await TauriIpcService.writePty(activePaneId, `${cmd}\r`);
    setCurrentView('terminals');
  };

  const broadcastToAllPanes = async (cmd: string) => {
    if (tabs.length === 0) {
      setBroadcastNotice('No active terminal tabs open to broadcast.');
      setTimeout(() => setBroadcastNotice(null), 2500);
      return;
    }

    const paneIds: string[] = [];
    tabs.forEach((tab) => {
      const collect = (node: TerminalPaneNode) => {
        if (node.type === 'leaf' && node.paneId) {
          paneIds.push(node.paneId);
        }
        if (node.children) {
          node.children.forEach(collect);
        }
      };
      collect(tab.rootNode);
    });

    for (const pid of paneIds) {
      await TauriIpcService.writePty(pid, `${cmd}\r`);
    }

    setBroadcastNotice(`Broadcasted snippet to ${paneIds.length} open terminal pane(s)!`);
    setTimeout(() => setBroadcastNotice(null), 3000);
  };

  const copyCommand = (id: string, cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="h-full w-full flex flex-col p-6 bg-slate-950 overflow-y-auto select-none">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <Code2 className="text-emerald-400" size={22} />
            <span>Command Snippets & Automation</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Save reusable shell scripts and Run or Paste them directly into active SSH terminals.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center space-x-2 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold shadow-md transition-all self-start md:self-auto"
        >
          <Plus size={15} />
          <span>New Snippet</span>
        </button>
      </div>

      {broadcastNotice && (
        <div className="my-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2 shadow-lg">
          <Radio size={14} className="animate-pulse text-emerald-400" />
          <span>{broadcastNotice}</span>
        </div>
      )}

      {/* Snippet List */}
      <div className="space-y-3 mt-4">
        {snippets.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs border border-slate-800 rounded-lg bg-slate-900/20">
            No snippets saved yet. Click 'New Snippet' to add reusable scripts.
          </div>
        ) : (
          snippets.map((snip) => (
            <div
              key={snip.id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-sm text-white font-mono truncate">
                    {snip.title}
                  </span>
                  {snip.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-400 border border-slate-700 flex items-center space-x-1"
                    >
                      <Tag size={9} />
                      <span>{t}</span>
                    </span>
                  ))}
                </div>

                <div className="p-2 bg-slate-950 rounded-lg font-mono text-xs text-emerald-400 overflow-x-auto border border-slate-800">
                  {snip.command}
                </div>

                {snip.description && (
                  <p className="text-xs text-slate-400">{snip.description}</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-2 self-end md:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => copyCommand(snip.id, snip.command)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                  title="Copy command to clipboard"
                >
                  {copiedId === snip.id ? (
                    <Check size={14} className="text-emerald-400" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => pasteIntoActivePane(snip.command)}
                  className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
                  title="Paste command into active terminal without pressing Enter"
                >
                  <ClipboardPaste size={12} className="text-sky-400" />
                  <span>Paste</span>
                </button>

                <button
                  type="button"
                  onClick={() => executeInActivePane(snip.command)}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold shadow-sm transition-all"
                  title="Execute in currently active terminal pane"
                >
                  <Play size={12} fill="currentColor" />
                  <span>Run</span>
                </button>

                <button
                  type="button"
                  onClick={() => broadcastToAllPanes(snip.command)}
                  className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
                  title="Broadcast to all active split panes simultaneously"
                >
                  <Radio size={12} className="text-emerald-400" />
                  <span className="hidden sm:inline">Broadcast</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenEdit(snip)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                  title="Edit Snippet"
                >
                  <Pencil size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteConfirmSnippetId(snip.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                  title="Delete Snippet"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-white">
                {editingSnippet ? 'Edit Command Snippet' : 'New Command Snippet'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">Title</label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. Restart Production Nginx"
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">
                Shell Command / Script
              </label>
              <textarea
                required
                rows={4}
                value={formCommand}
                onChange={(e) => setFormCommand(e.target.value)}
                placeholder="systemctl restart nginx && journalctl -u nginx -n 20 --no-pager"
                className="w-full bg-slate-950 border border-slate-700 rounded-md p-2 text-xs text-emerald-400 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">
                Tags (Comma-separated)
              </label>
              <input
                type="text"
                value={formTags}
                onChange={(e) => setFormTags(e.target.value)}
                placeholder="web, nginx, restart"
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">
                Description (Optional)
              </label>
              <input
                type="text"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Safe restart with log tailing"
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded text-xs transition-colors shadow-sm"
              >
                Save Snippet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Snippet Confirmation Modal */}
      {deleteConfirmSnippetId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-semibold text-white">Delete Snippet?</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Are you sure you want to delete this command snippet? This cannot be undone.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmSnippetId(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteSnippet(deleteConfirmSnippetId);
                  setDeleteConfirmSnippetId(null);
                }}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded text-xs transition-colors shadow-sm cursor-pointer"
              >
                Delete Snippet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
