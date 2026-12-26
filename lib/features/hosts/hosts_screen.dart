import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/os_distro_icon.dart';
import '../../data/models/vault_models.dart';
import '../../data/services/vault_storage_service.dart';
import 'host_editor_sheet.dart';

class HostsScreen extends StatefulWidget {
  final VaultStorageService vault;
  final void Function(HostConfig host) onConnectTerminal;
  final void Function(HostConfig host) onOpenSftp;

  const HostsScreen({
    super.key,
    required this.vault,
    required this.onConnectTerminal,
    required this.onOpenSftp,
  });

  @override
  State<HostsScreen> createState() => _HostsScreenState();
}

class _HostsScreenState extends State<HostsScreen> {
  String _search = '';

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.vault,
      builder: (context, _) {
        final hosts = widget.vault.hosts.where((h) {
          final q = _search.toLowerCase();
          return h.name.toLowerCase().contains(q) ||
              h.hostname.toLowerCase().contains(q) ||
              h.username.toLowerCase().contains(q);
        }).toList();

        return Scaffold(
          appBar: AppBar(
            title: const Text('Hosts & Servers', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
            actions: [
              IconButton(
                icon: const Icon(Icons.add_circle_outline, color: AppTheme.emerald),
                tooltip: 'Add Host',
                onPressed: () => showHostEditorSheet(context, widget.vault),
              ),
            ],
          ),
          body: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
                child: TextField(
                  onChanged: (v) => setState(() => _search = v),
                  decoration: const InputDecoration(
                    hintText: 'Search hosts, IP, or username...',
                    prefixIcon: Icon(Icons.search, size: 20),
                    isDense: true,
                  ),
                ),
              ),
              Expanded(
                child: hosts.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(Icons.dns_outlined, size: 48, color: AppTheme.textMuted),
                              const SizedBox(height: 12),
                              const Text('No saved servers yet', style: TextStyle(fontWeight: FontWeight.bold)),
                              const SizedBox(height: 6),
                              const Text(
                                'Add a host manually or sync from OpTerm Desktop via Wi-Fi Direct.',
                                textAlign: TextAlign.center,
                                style: TextStyle(color: AppTheme.textMuted, fontSize: 13),
                              ),
                              const SizedBox(height: 16),
                              ElevatedButton.icon(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: AppTheme.emerald,
                                  foregroundColor: const Color(0xFF022C22),
                                ),
                                onPressed: () => showHostEditorSheet(context, widget.vault),
                                icon: const Icon(Icons.add),
                                label: const Text('Add First Host'),
                              ),
                            ],
                          ),
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 0, 16, 20),
                        itemCount: hosts.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 10),
                        itemBuilder: (ctx, i) {
                          final host = hosts[i];
                          final addr = '${host.username}@${host.hostname}:${host.port}';
                          final hasKey = host.privateKeyId != null && host.privateKeyId!.isNotEmpty;
                          return Card(
                            child: Padding(
                              padding: const EdgeInsets.all(14),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      OsDistroIcon(distro: host.osDistro, size: 22),
                                      const SizedBox(width: 8),
                                      Expanded(
                                        child: Text(
                                          host.name,
                                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                      if (hasKey)
                                        Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                          margin: const EdgeInsets.only(right: 4),
                                          decoration: BoxDecoration(
                                            color: AppTheme.emerald.withValues(alpha: 0.15),
                                            borderRadius: BorderRadius.circular(6),
                                          ),
                                          child: const Text(
                                            'KEY',
                                            style: TextStyle(
                                              fontSize: 10,
                                              fontWeight: FontWeight.bold,
                                              color: AppTheme.emerald,
                                            ),
                                          ),
                                        ),
                                      IconButton(
                                        icon: const Icon(Icons.copy, size: 16, color: AppTheme.textMuted),
                                        tooltip: 'Copy SSH Address',
                                        onPressed: () {
                                          Clipboard.setData(ClipboardData(text: addr));
                                          ScaffoldMessenger.of(context).showSnackBar(
                                            SnackBar(content: Text('Copied $addr')),
                                          );
                                        },
                                      ),
                                      IconButton(
                                        icon: const Icon(Icons.edit_outlined, size: 17, color: AppTheme.textMuted),
                                        onPressed: () => showHostEditorSheet(context, widget.vault, existing: host),
                                      ),
                                      IconButton(
                                        icon: const Icon(Icons.delete_outline, size: 17, color: Colors.redAccent),
                                        onPressed: () => widget.vault.deleteHost(host.id),
                                      ),
                                    ],
                                  ),
                                  Text(
                                    addr,
                                    style: const TextStyle(color: AppTheme.textMuted, fontFamily: 'monospace', fontSize: 12),
                                  ),
                                  const SizedBox(height: 12),
                                  Row(
                                    children: [
                                      Expanded(
                                        child: ElevatedButton.icon(
                                          style: ElevatedButton.styleFrom(
                                            backgroundColor: AppTheme.emerald,
                                            foregroundColor: const Color(0xFF022C22),
                                          ),
                                          onPressed: () => widget.onConnectTerminal(host),
                                          icon: const Icon(Icons.play_arrow, size: 18),
                                          label: const Text('Connect SSH'),
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      OutlinedButton.icon(
                                        onPressed: () => widget.onOpenSftp(host),
                                        icon: const Icon(Icons.folder_outlined, size: 17),
                                        label: const Text('SFTP'),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        );
      },
    );
  }
}
