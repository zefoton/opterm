import React from 'react';
import { LayoutGrid, Monitor } from 'lucide-react';
import { DistroType } from '../../types';

import ubuntuSvg from '../../assets/os/ubuntu.svg';
import debianSvg from '../../assets/os/debian.svg';
import fedoraSvg from '../../assets/os/fedora.svg';
import centosSvg from '../../assets/os/centos.svg';
import rhelSvg from '../../assets/os/rhel.svg';
import archSvg from '../../assets/os/arch.svg';
import alpineSvg from '../../assets/os/alpine.svg';
import kaliSvg from '../../assets/os/kali.svg';
import amazonSvg from '../../assets/os/amazon.svg';
import windowsSvg from '../../assets/os/windows.svg';
import macosSvg from '../../assets/os/macos.svg';
import linuxSvg from '../../assets/os/linux.svg';

export interface OsOption {
  id: DistroType;
  label: string;
  color: string;
}

export const OS_DISTRO_OPTIONS: OsOption[] = [
  { id: 'ubuntu', label: 'Ubuntu', color: '#E95420' },
  { id: 'debian', label: 'Debian', color: '#D70A53' },
  { id: 'fedora', label: 'Fedora', color: '#51A2DA' },
  { id: 'centos', label: 'CentOS', color: '#93227F' },
  { id: 'rhel', label: 'Red Hat (RHEL)', color: '#EE0000' },
  { id: 'arch', label: 'Arch Linux', color: '#1793D1' },
  { id: 'alpine', label: 'Alpine Linux', color: '#0D597F' },
  { id: 'kali', label: 'Kali Linux', color: '#268BEE' },
  { id: 'amazon', label: 'Amazon Linux', color: '#FF9900' },
  { id: 'windows', label: 'Windows Server / OpenSSH', color: '#0078D4' },
  { id: 'macos', label: 'macOS', color: '#E2E8F0' },
  { id: 'linux', label: 'Generic Linux (Tux)', color: '#FCC624' },
];

export const getOsLabel = (distro?: string): string => {
  const d = (distro || 'linux').toLowerCase();
  if (d.includes('ubuntu')) return 'Ubuntu';
  if (d.includes('debian')) return 'Debian';
  if (d.includes('fedora')) return 'Fedora';
  if (d.includes('centos')) return 'CentOS';
  if (d.includes('rhel') || d.includes('redhat') || d.includes('rocky') || d.includes('alma')) return 'RHEL';
  if (d.includes('arch')) return 'Arch';
  if (d.includes('alpine')) return 'Alpine';
  if (d.includes('kali')) return 'Kali';
  if (d.includes('amazon') || d.includes('amzn')) return 'Amazon';
  if (d.includes('windows') || d.includes('win')) return 'Windows';
  if (d.includes('macos') || d.includes('darwin')) return 'macOS';
  if (d.includes('workspace')) return 'Workspace';
  if (d.includes('local')) return 'Local';
  return 'Linux';
};

export const getOsIconSrc = (distro?: string): string => {
  const d = (distro || 'linux').toLowerCase();
  if (d.includes('ubuntu')) return ubuntuSvg;
  if (d.includes('debian')) return debianSvg;
  if (d.includes('fedora')) return fedoraSvg;
  if (d.includes('centos')) return centosSvg;
  if (d.includes('rhel') || d.includes('redhat') || d.includes('rocky') || d.includes('alma')) return rhelSvg;
  if (d.includes('arch')) return archSvg;
  if (d.includes('alpine')) return alpineSvg;
  if (d.includes('kali')) return kaliSvg;
  if (d.includes('amazon') || d.includes('amzn')) return amazonSvg;
  if (d.includes('windows') || d.includes('win')) return windowsSvg;
  if (d.includes('macos') || d.includes('darwin') || d.includes('apple')) return macosSvg;
  return linuxSvg;
};

interface OsDistroIconProps {
  distro?: string;
  size?: number;
  className?: string;
  showOnlineDot?: boolean;
}

export const OsDistroIcon: React.FC<OsDistroIconProps> = ({
  distro = 'linux',
  size = 18,
  className = '',
  showOnlineDot = false,
}) => {
  const d = (distro || 'linux').toLowerCase();

  const renderBadge = () => {
    if (d.includes('workspace')) {
      return (
        <div
          style={{ width: size, height: size }}
          className="rounded-md bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0 text-emerald-400"
        >
          <LayoutGrid style={{ width: size * 0.68, height: size * 0.68 }} />
        </div>
      );
    }

    if (d.includes('local')) {
      return (
        <div
          style={{ width: size, height: size }}
          className="rounded-md bg-sky-500/20 border border-sky-500/40 flex items-center justify-center shrink-0 text-sky-400"
        >
          <Monitor style={{ width: size * 0.68, height: size * 0.68 }} />
        </div>
      );
    }

    const src = getOsIconSrc(d);
    return (
      <img
        src={src}
        alt={getOsLabel(d)}
        style={{ width: size, height: size }}
        className="object-contain shrink-0 select-none pointer-events-none"
        draggable={false}
      />
    );
  };

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      {renderBadge()}
      {showOnlineDot && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[var(--bg-panel)]"
          title="Connected"
        />
      )}
    </div>
  );
};
