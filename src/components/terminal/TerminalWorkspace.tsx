import React, { Suspense, lazy } from 'react';
import { Allotment } from 'allotment';
import 'allotment/dist/style.css';
import { Terminal, Plus } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TerminalPaneNode } from '../../types';
import { TerminalPaneComponent } from './TerminalPaneComponent';
import { ServerSelectDropdown } from '../common/ServerSelectDropdown';
import logoImg from '../../assets/logo.png';

const SettingsView = lazy(() =>
  import('../settings/SettingsView').then((m) => ({ default: m.SettingsView }))
);

const SplitNodeRenderer: React.FC<{ node: TerminalPaneNode }> = ({ node }) => {
  if (node.type === 'leaf' && node.paneId) {
    return (
      <div className="h-full w-full p-1 box-border">
        <TerminalPaneComponent
          paneId={node.paneId}
          hostId={node.hostId || ''}
          hostName={node.hostName || 'Terminal'}
        />
      </div>
    );
  }

  if (node.children && node.children.length > 0) {
    const isVerticalRows = node.type === 'horizontal';
    return (
      <Allotment
        vertical={isVerticalRows}
        defaultSizes={node.sizes || [50, 50]}
        separator={false}
      >
        {node.children.map((child) => (
          <Allotment.Pane key={child.id} minSize={140}>
            <SplitNodeRenderer node={child} />
          </Allotment.Pane>
        ))}
      </Allotment>
    );
  }

  return null;
};

export const TerminalWorkspace: React.FC = () => {
  const {
    tabs,
    activeTabId,
    hosts,
    openTerminalTab,
    openLocalTerminal,
    openDrawer,
  } = useAppStore();

  if (tabs.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 text-slate-400 p-8 select-none">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto shadow-inner p-2.5">
            <img
              src={logoImg}
              alt="OpTerm Logo"
              className="w-full h-full object-contain drop-shadow-[0_0_12px_rgba(16,185,129,0.45)]"
            />
          </div>
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-white">
              No Active Terminal Sessions
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Launch a local shell, add a new server host, or select a saved server to start an interactive SSH session.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {/* 1. Add Server Host */}
            <button
              type="button"
              onClick={() => openDrawer('config', null)}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Server Host</span>
            </button>

            {/* 2. Local Shell */}
            <button
              type="button"
              onClick={() => openLocalTerminal()}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white border border-slate-800 hover:border-slate-700 font-semibold text-xs transition-colors shadow-sm cursor-pointer"
            >
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>Local Shell</span>
            </button>

            {/* 3. Custom Styled Select Server Dropdown */}
            <ServerSelectDropdown
              hosts={hosts}
              onSelectHost={(host) => openTerminalTab(host)}
              placeholder="Select Server"
              align="center"
              showAddHostAction={true}
              onAddHost={() => openDrawer('config', null)}
              buttonClassName="px-4 py-2 font-semibold shadow-sm"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
      {/* Split Pane Tree Workspace with 8px gap padding */}
      <div className="flex-1 relative overflow-hidden p-1">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              className={`absolute inset-0 z-10 ${isActive ? 'block pointer-events-auto' : 'hidden pointer-events-none'}`}
              style={{ display: isActive ? 'block' : 'none' }}
            >
              {tab.isSettings ? (
                <div className="h-full w-full overflow-hidden bg-slate-950">
                  <Suspense fallback={<div className="flex-1 flex items-center justify-center h-full text-xs text-slate-500">Loading settings...</div>}>
                    <SettingsView onBack={() => {
                      const nonSettingsTabs = tabs.filter((t) => !t.isSettings && t.id !== tab.id);
                      if (nonSettingsTabs.length > 0) {
                        useAppStore.getState().setActiveTabId(nonSettingsTabs[nonSettingsTabs.length - 1].id);
                      } else {
                        useAppStore.getState().closeTerminalTab(tab.id);
                      }
                    }} />
                  </Suspense>
                </div>
              ) : (
                <SplitNodeRenderer node={tab.rootNode} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
