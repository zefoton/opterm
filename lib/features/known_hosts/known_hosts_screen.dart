import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/theme/app_theme.dart';
import '../../data/services/vault_storage_service.dart';

class KnownHostsScreen extends StatelessWidget {
  final VaultStorageService vault;
  const KnownHostsScreen({super.key, required this.vault});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: vault,
      builder: (context, _) {
        return Scaffold(
          appBar: AppBar(
            title: const Text('Known Hosts (Anti-MITM)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          ),
          body: vault.knownHosts.isEmpty
              ? const Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.verified_user_outlined, size: 48, color: AppTheme.textMuted),
                        SizedBox(height: 12),
                        Text('No verified host keys yet', style: TextStyle(fontWeight: FontWeight.bold)),
                        SizedBox(height: 6),
                        Text(
                          'Server SSH fingerprints are automatically pinned here on your first connection (TOFU).',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: AppTheme.textMuted, fontSize: 13),
                        ),
                      ],
                    ),
                  ),
                )
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: vault.knownHosts.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (ctx, i) {
                    final kh = vault.knownHosts[i];
                    final endpoint = '${kh.hostname}:${kh.port}';
                    return Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                const Icon(Icons.verified_user, size: 18, color: AppTheme.emerald),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(endpoint, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                                ),
                                IconButton(
                                  icon: const Icon(Icons.copy, size: 16, color: AppTheme.textMuted),
                                  tooltip: 'Copy Fingerprint',
                                  onPressed: () {
                                    Clipboard.setData(ClipboardData(text: kh.fingerprint));
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(content: Text('Fingerprint copied')),
                                    );
                                  },
                                ),
                                IconButton(
                                  icon: const Icon(Icons.delete_outline, size: 17, color: Colors.redAccent),
                                  tooltip: 'Forget Host Key',
                                  onPressed: () => vault.deleteKnownHost(kh.id),
                                ),
                              ],
                            ),
                            Text(
                              '${kh.keyType} • ${kh.fingerprint}',
                              style: const TextStyle(fontFamily: 'monospace', fontSize: 11, color: AppTheme.textMuted),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
        );
      },
    );
  }
}
