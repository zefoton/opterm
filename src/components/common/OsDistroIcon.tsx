import React from 'react';
import { LayoutGrid, Monitor } from 'lucide-react';
import { DistroType } from '../../types';

import alpineSvg from '../../assets/os/alpine.svg';
import amazonSvg from '../../assets/os/amazon.svg';

// High-resolution official icons from assets/distro_icons (extracted from newest assets)
import ubuntuPng from '../../assets/distro_icons/ubuntu.png';
import debianPng from '../../assets/distro_icons/debian.png';
import fedoraPng from '../../assets/distro_icons/fedora.png';
import centosPng from '../../assets/distro_icons/centos.png';
import rhelPng from '../../assets/distro_icons/rhel.png';
import archPng from '../../assets/distro_icons/arch.png';
import kaliPng from '../../assets/distro_icons/kali.png';
import windows11Png from '../../assets/distro_icons/windows11.png';
import macosPng from '../../assets/distro_icons/macos.png';
import linuxPng from '../../assets/distro_icons/linux.png';
import susePng from '../../assets/distro_icons/suse.png';
import freebsdPng from '../../assets/distro_icons/freebsd.png';
import oraclePng from '../../assets/distro_icons/oracle.png';
import raspberryPng from '../../assets/distro_icons/raspberry.png';
import proxmoxPng from '../../assets/distro_icons/proxmox.png';
import dockerPng from '../../assets/distro_icons/docker.png';
import k8sPng from '../../assets/distro_icons/kubernetes.png';
import awsPng from '../../assets/distro_icons/aws.png';
import digitaloceanPng from '../../assets/distro_icons/digitalocean.png';
import gcpPng from '../../assets/distro_icons/googlecloud.png';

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
  { id: 'suse', label: 'openSUSE / SLES', color: '#73BA25' },
  { id: 'freebsd', label: 'FreeBSD', color: '#AB2B28' },
  { id: 'oracle', label: 'Oracle Linux', color: '#F80000' },
  { id: 'raspberry', label: 'Raspberry Pi OS', color: '#C51A4A' },
  { id: 'proxmox', label: 'Proxmox VE', color: '#E57000' },
  { id: 'kali', label: 'Kali Linux', color: '#268BEE' },
  { id: 'amazon', label: 'Amazon Linux', color: '#FF9900' },
  { id: 'windows', label: 'Windows Server / OpenSSH', color: '#0078D4' },
  { id: 'macos', label: 'macOS', color: '#E2E8F0' },
  { id: 'docker', label: 'Docker Container Node', color: '#2496ED' },
  { id: 'kubernetes', label: 'Kubernetes Node', color: '#326CE5' },
  { id: 'aws', label: 'AWS EC2 Instance', color: '#FF9900' },
  { id: 'digitalocean', label: 'DigitalOcean Droplet', color: '#0080FF' },
  { id: 'googlecloud', label: 'Google Cloud Compute', color: '#4285F4' },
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
  if (d.includes('suse') || d.includes('opensuse')) return 'openSUSE';
  if (d.includes('freebsd') || d.includes('bsd')) return 'FreeBSD';
  if (d.includes('oracle')) return 'Oracle Linux';
  if (d.includes('raspberry') || d.includes('raspbian')) return 'Raspberry Pi';
  if (d.includes('proxmox')) return 'Proxmox';
  if (d.includes('kali')) return 'Kali';
  if (d.includes('docker')) return 'Docker';
  if (d.includes('kubernetes') || d.includes('k8s')) return 'Kubernetes';
  if (d.includes('aws') || d.includes('ec2')) return 'AWS';
  if (d.includes('digitalocean') || d.includes('do')) return 'DigitalOcean';
  if (d.includes('gcp') || d.includes('google')) return 'Google Cloud';
  if (d.includes('amazon') || d.includes('amzn')) return 'Amazon';
  if (d.includes('windows') || d.includes('win')) return 'Windows';
  if (d.includes('macos') || d.includes('darwin')) return 'macOS';
  if (d.includes('workspace')) return 'Workspace';
  if (d.includes('local')) return 'Local';
  return 'Linux';
};

export const getOsIconSrc = (distro?: string): string => {
  const d = (distro || 'linux').toLowerCase();
  if (d.includes('ubuntu')) return ubuntuPng;
  if (d.includes('debian')) return debianPng;
  if (d.includes('fedora')) return fedoraPng;
  if (d.includes('centos')) return centosPng;
  if (d.includes('rhel') || d.includes('redhat') || d.includes('rocky') || d.includes('alma')) return rhelPng;
  if (d.includes('arch')) return archPng;
  if (d.includes('alpine')) return alpineSvg;
  if (d.includes('suse') || d.includes('opensuse')) return susePng;
  if (d.includes('freebsd') || d.includes('bsd')) return freebsdPng;
  if (d.includes('oracle')) return oraclePng;
  if (d.includes('raspberry') || d.includes('raspbian')) return raspberryPng;
  if (d.includes('proxmox')) return proxmoxPng;
  if (d.includes('docker')) return dockerPng;
  if (d.includes('kubernetes') || d.includes('k8s')) return k8sPng;
  if (d.includes('aws') || d.includes('ec2')) return awsPng;
  if (d.includes('digitalocean') || d.includes('do')) return digitaloceanPng;
  if (d.includes('gcp') || d.includes('google')) return gcpPng;
  if (d.includes('kali')) return kaliPng;
  if (d.includes('amazon') || d.includes('amzn')) return amazonSvg;
  if (d.includes('windows') || d.includes('win')) return windows11Png;
  if (d.includes('macos') || d.includes('darwin') || d.includes('apple')) return macosPng;
  return linuxPng;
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
