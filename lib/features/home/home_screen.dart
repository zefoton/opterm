import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/vault_models.dart';
import '../../data/services/port_forward_service.dart';
import '../../data/services/terminal_manager_service.dart';
import '../../data/services/vault_storage_service.dart';
import '../forwards/port_forward_screen.dart';
import '../hosts/hosts_screen.dart';
import '../keychain/keychain_screen.dart';
import '../known_hosts/known_hosts_screen.dart';
import '../sftp/sftp_screen.dart';
import '../snippets/snippets_screen.dart';

class HomeScreen extends StatelessWidget {
  final VaultStorageService vault;
  final TerminalManagerService terminalManager;
  final PortForwardService forwardService;
  final void Function(HostConfig host) onConnectTerminal;
  final VoidCallback onSwitchToTerminalTab;

  const HomeScreen({
    super.key,
    required this.vault,
    required this.terminalManager,
    required this.forwardService,
    required this.onConnectTerminal,
    required this.onSwitchToTerminalTab,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Listenable.merge([vault, terminalManager, forwardService]),
      builder: (context, _) {
        final menuItems = [
          _HomeModuleItem(
            title: 'Hosts & Servers',
            subtitle: '${vault.hosts.length} saved server(s)',
            icon: Icons.dns_outlined,
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => HostsScreen(
                  vault: vault,
                  onConnectTerminal: (h) {
                    Navigator.pop(context);
                    onConnectTerminal(h);
                  },
                  onOpenSftp: (h) {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => SftpScreen(vault: vault, initialHost: h)),
                    );
                  },
                ),
              ),
            ),
          ),
          _HomeModuleItem(
            title: 'Keychain (SSH Keys)',
            subtitle: '${vault.keys.length} key(s) stored',
            icon: Icons.vpn_key_outlined,
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => KeychainScreen(vault: vault)),
            ),
          ),
          _HomeModuleItem(
            title: 'Port Forwarding',
            subtitle: '${vault.forwards.length} tunnel rule(s)',
            icon: Icons.swap_horiz,
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => PortForwardScreen(vault: vault, forwardService: forwardService),
              ),
            ),
          ),
          _HomeModuleItem(
            title: 'Command Snippets',
            subtitle: '${vault.snippets.length} snippet(s)',
            icon: Icons.code,
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => SnippetsScreen(
                  vault: vault,
                  onRunSnippet: terminalManager.sessions.isEmpty
                      ? null
                      : (cmd) {
                          terminalManager.sendToActive('$cmd\n');
                          Navigator.pop(context);
                          onSwitchToTerminalTab();
                        },
                ),
              ),
            ),
          ),
          _HomeModuleItem(
            title: 'Known Hosts',
            subtitle: '${vault.knownHosts.length} verified key(s)',
            icon: Icons.verified_user_outlined,
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => KnownHostsScreen(vault: vault)),
            ),
          ),
          _HomeModuleItem(
            title: 'SFTP File Manager',
            subtitle: 'Browse & manage remote files',
            icon: Icons.folder_outlined,
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => SftpScreen(vault: vault)),
            ),
          ),
        ];

        return Scaffold(
          appBar: AppBar(
            title: Row(
              children: [
                Image.asset('assets/logo.png', width: 26, height: 26),
                const SizedBox(width: 10),
                const Text('OpTerm by Zefoton', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
              ],
            ),
            actions: [
              if (terminalManager.sessions.isNotEmpty)
                TextButton.icon(
                  onPressed: onSwitchToTerminalTab,
                  icon: const Icon(Icons.terminal, size: 16, color: AppTheme.emerald),
                  label: Text(
                    '${terminalManager.sessions.length} Active',
                    style: const TextStyle(color: AppTheme.emerald, fontWeight: FontWeight.bold),
                  ),
                ),
            ],
          ),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Offline Zero-Knowledge Vault',
                              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${vault.hosts.length} Hosts • ${vault.keys.length} Keys • ${terminalManager.sessions.length} Active Sessions',
                              style: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                            ),
                          ],
                        ),
                      ),
                      ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.emerald,
                          foregroundColor: const Color(0xFF022C22),
                        ),
                        onPressed: () {
                          if (vault.hosts.isNotEmpty) {
                            onSwitchToTerminalTab();
                          } else {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => HostsScreen(
                                  vault: vault,
                                  onConnectTerminal: (h) {
                                    Navigator.pop(context);
                                    onConnectTerminal(h);
                                  },
                                  onOpenSftp: (h) {
                                    Navigator.push(
                                      context,
                                      MaterialPageRoute(builder: (_) => SftpScreen(vault: vault, initialHost: h)),
                                    );
                                  },
                                ),
                              ),
                            );
                          }
                        },
                        icon: const Icon(Icons.bolt, size: 17),
                        label: const Text('Connect'),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),
              const Padding(
                padding: EdgeInsets.only(left: 4, bottom: 8),
                child: Text(
                  'WORKSPACE & TOOLS',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 1.1,
                    color: AppTheme.textMuted,
                  ),
                ),
              ),
              ...menuItems.map(
                (item) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Card(
                    child: ListTile(
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                      leading: Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: AppTheme.emerald.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Icon(item.icon, color: AppTheme.emerald, size: 21),
                      ),
                      title: Text(item.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                      subtitle: Text(item.subtitle, style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
                      trailing: const Icon(Icons.chevron_right, color: AppTheme.textMuted),
                      onTap: item.onTap,
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _HomeModuleItem {
  final String title;
  final String subtitle;
  final IconData icon;
  final VoidCallback onTap;

  const _HomeModuleItem({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.onTap,
  });
}
