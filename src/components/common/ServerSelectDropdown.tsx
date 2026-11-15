import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Server, Plus } from 'lucide-react';
import { HostConfig, DistroType } from '../../types';
import { OsDistroIcon, OS_DISTRO_OPTIONS } from './OsDistroIcon';

interface ServerSelectDropdownProps {
  hosts: HostConfig[];
  selectedHostId?: string;
  onSelectHost: (host: HostConfig) => void;
  includeLocalOption?: boolean;
  onSelectLocal?: () => void;
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  align?: 'left' | 'right' | 'center';
  showAddHostAction?: boolean;
  onAddHost?: () => void;
  compact?: boolean;
}

export const ServerSelectDropdown: React.FC<ServerSelectDropdownProps> = ({
  hosts,
  selectedHostId,
  onSelectHost,
  includeLocalOption = false,
  onSelectLocal,
  placeholder = 'Select Server...',
  className = '',
  buttonClassName = '',
  menuClassName = '',
  align = 'left',
  showAddHostAction = false,
  onAddHost,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const selectedHost = hosts.find((h) => h.id === selectedHostId);
  const isLocalSelected = includeLocalOption && selectedHostId === 'local';

  const alignClass =
    align === 'right'
      ? 'right-0'
      : align === 'center'
      ? 'left-1/2 -translate-x-1/2'
      : 'left-0';

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center justify-between gap-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white rounded-lg transition-all focus:outline-none focus:border-emerald-500/50 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs'
        } ${buttonClassName}`}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {isLocalSelected ? (
            <>
              <OsDistroIcon distro="local" size={compact ? 15 : 17} />
              <span className="font-medium text-white truncate">Local Workstation</span>
            </>
          ) : selectedHost ? (
            <>
              <OsDistroIcon distro={selectedHost.osDistro} size={compact ? 15 : 17} />
              <span className="font-medium text-white truncate">{selectedHost.name}</span>
              {!compact && (
                <span className="text-[11px] font-mono text-slate-400 truncate">
                  ({selectedHost.username}@{selectedHost.hostname})
                </span>
              )}
            </>
          ) : (
            <>
              <Server className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-medium text-white truncate">{placeholder}</span>
            </>
          )}
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-emerald-400' : ''
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute top-full mt-1.5 min-w-[260px] max-h-72 overflow-y-auto bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 py-1.5 divide-y divide-slate-800 ${alignClass} ${menuClassName}`}
        >
          {includeLocalOption && onSelectLocal && (
            <div className="px-1.5 pb-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSelectLocal();
                }}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                  isLocalSelected
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'hover:bg-slate-800 text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <OsDistroIcon distro="local" size={18} />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">
                      Local Workstation
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      Local Filesystem & Shell
                    </div>
                  </div>
                </div>
                {isLocalSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
              </button>
            </div>
          )}

          <div className="px-1.5 py-1 space-y-0.5">
            {hosts.length === 0 ? (
              <div className="px-3 py-4 text-center">
                <p className="text-xs text-white font-medium">No saved servers yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Add a server host to connect via SSH/SFTP
                </p>
              </div>
            ) : (
              hosts.map((host) => {
                const isSelected = host.id === selectedHostId;
                return (
                  <button
                    key={host.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onSelectHost(host);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors group cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'hover:bg-slate-800 text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <OsDistroIcon distro={host.osDistro} size={18} />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white group-hover:text-emerald-400 transition-colors truncate">
                          {host.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {host.username}@{host.hostname}:{host.port}
                        </div>
                      </div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          {showAddHostAction && onAddHost && (
            <div className="px-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onAddHost();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Server Host...</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface OsSelectDropdownProps {
  value: DistroType;
  onChange: (distro: DistroType) => void;
  className?: string;
}

export const OsSelectDropdown: React.FC<OsSelectDropdownProps> = ({
  value,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const selectedOption =
    OS_DISTRO_OPTIONS.find((opt) => opt.id === value) ||
    OS_DISTRO_OPTIONS[OS_DISTRO_OPTIONS.length - 1];

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-3 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-md text-xs text-white focus:outline-none focus:border-emerald-500/50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 truncate">
          <OsDistroIcon distro={selectedOption.id} size={17} />
          <span className="font-medium text-white truncate">{selectedOption.label}</span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
            open ? 'rotate-180 text-emerald-400' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 max-h-60 overflow-y-auto bg-slate-900 border border-slate-800 rounded-lg shadow-2xl z-50 py-1 px-1 space-y-0.5">
          {OS_DISTRO_OPTIONS.map((opt) => {
            const isSelected = opt.id === value;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onChange(opt.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-500/15 text-emerald-300 font-medium'
                    : 'text-white hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <OsDistroIcon distro={opt.id} size={17} />
                  <span className="truncate">{opt.label}</span>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
