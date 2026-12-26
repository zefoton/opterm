import 'package:flutter/material.dart';

class OsDistroOption {
  final String id;
  final String label;
  final String asset;

  const OsDistroOption(this.id, this.label, this.asset);
}

const List<OsDistroOption> optermOsDistros = [
  OsDistroOption('ubuntu', 'Ubuntu', 'assets/distro_icons/ubuntu.png'),
  OsDistroOption('debian', 'Debian', 'assets/distro_icons/debian.png'),
  OsDistroOption('linux', 'Linux', 'assets/distro_icons/linux.png'),
  OsDistroOption('arch', 'Arch Linux', 'assets/distro_icons/arch.png'),
  OsDistroOption('fedora', 'Fedora', 'assets/distro_icons/fedora.png'),
  OsDistroOption('centos', 'CentOS', 'assets/distro_icons/centos.png'),
  OsDistroOption('rhel', 'RHEL', 'assets/distro_icons/rhel.png'),
  OsDistroOption('kali', 'Kali Linux', 'assets/distro_icons/kali.png'),
  OsDistroOption('suse', 'openSUSE', 'assets/distro_icons/suse.png'),
  OsDistroOption('freebsd', 'FreeBSD', 'assets/distro_icons/freebsd.png'),
  OsDistroOption('oracle', 'Oracle Linux', 'assets/distro_icons/oracle.png'),
  OsDistroOption('raspberry', 'Raspberry Pi', 'assets/distro_icons/raspberry.png'),
  OsDistroOption('proxmox', 'Proxmox VE', 'assets/distro_icons/proxmox.png'),
  OsDistroOption('docker', 'Docker', 'assets/distro_icons/docker.png'),
  OsDistroOption('kubernetes', 'Kubernetes', 'assets/distro_icons/kubernetes.png'),
  OsDistroOption('aws', 'AWS', 'assets/distro_icons/aws.png'),
  OsDistroOption('digitalocean', 'DigitalOcean', 'assets/distro_icons/digitalocean.png'),
  OsDistroOption('googlecloud', 'Google Cloud', 'assets/distro_icons/googlecloud.png'),
  OsDistroOption('windows', 'Windows', 'assets/distro_icons/windows11.png'),
  OsDistroOption('macos', 'macOS', 'assets/distro_icons/macos.png'),
];

String resolveOsAsset(String? distro) {
  final key = (distro ?? 'linux').toLowerCase().trim();
  for (final opt in optermOsDistros) {
    if (opt.id == key) return opt.asset;
  }
  if (key == 'amazon') return 'assets/distro_icons/aws.png';
  if (key == 'windows11') return 'assets/distro_icons/windows11.png';
  return 'assets/distro_icons/linux.png';
}

class OsDistroIcon extends StatelessWidget {
  final String? distro;
  final double size;

  const OsDistroIcon({super.key, this.distro, this.size = 24});

  @override
  Widget build(BuildContext context) {
    return Image.asset(
      resolveOsAsset(distro),
      width: size,
      height: size,
      fit: BoxFit.contain,
      errorBuilder: (_, __, ___) => Icon(Icons.dns_outlined, size: size, color: Colors.white70),
    );
  }
}
