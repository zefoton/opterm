import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/vault_models.dart';
import '../../data/services/ssh_keygen_service.dart';
import '../../data/services/vault_storage_service.dart';

class KeychainScreen extends StatelessWidget {
  final VaultStorageService vault;
  const KeychainScreen({super.key, required this.vault});

  void _showGenerateDialog(BuildContext context) {
    final nameCtrl = TextEditingController(text: 'mobile-ed25519');
    bool busy = false;
    String? err;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Generate Ed25519 SSH Key', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              const SizedBox(height: 12),
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(labelText: 'Key Name'),
              ),
              if (err != null) ...[
                const SizedBox(height: 8),
                Text(err!, style: const TextStyle(color: Colors.redAccent, fontSize: 12)),
              ],
              const SizedBox(height: 16),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.emerald,
                  foregroundColor: const Color(0xFF022C22),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                onPressed: busy
                    ? null
                    : () async {
                        setModalState(() => busy = true);
                        try {
                          final key = await SshKeygenService.generateEd25519(nameCtrl.text);
                          await vault.saveKey(key);
                          if (ctx.mounted) Navigator.pop(ctx);
                        } catch (e) {
                          setModalState(() {
                            busy = false;
                            err = e.toString();
                          });
                        }
                      },
                child: Text(busy ? 'Generating...' : 'Generate Key Pair', style: const TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showImportDialog(BuildContext context, {SshKeyItem? existing}) {
    final nameCtrl = TextEditingController(text: existing?.name ?? '');
    final pemCtrl = TextEditingController(text: existing?.privateKey ?? '');
    final passCtrl = TextEditingController();
    String? err;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  existing == null ? 'Import Private Key (PEM)' : 'Edit SSH Key',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Key Name'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: pemCtrl,
                  maxLines: 5,
                  style: const TextStyle(fontFamily: 'monospace', fontSize: 11),
                  decoration: const InputDecoration(
                    labelText: 'Private Key (-----BEGIN OPENSSH/RSA PRIVATE KEY-----)',
                    alignLabelWithHint: true,
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: passCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'Passphrase (only if PEM is encrypted)'),
                ),
                if (err != null) ...[
                  const SizedBox(height: 8),
                  Text(err!, style: const TextStyle(color: Colors.redAccent, fontSize: 12)),
                ],
                const SizedBox(height: 16),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.emerald,
                    foregroundColor: const Color(0xFF022C22),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  onPressed: () async {
                    try {
                      final key = await SshKeygenService.importFromPem(
                        name: nameCtrl.text,
                        privateKeyPem: pemCtrl.text,
                        passphrase: passCtrl.text,
                        existingId: existing?.id,
                        createdAt: existing?.createdAt,
                      );
                      await vault.saveKey(key);
                      if (ctx.mounted) Navigator.pop(ctx);
                    } catch (e) {
                      setModalState(() => err = e.toString());
                    }
                  },
                  child: const Text('Save SSH Key', style: TextStyle(fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: vault,
      builder: (context, _) {
        return Scaffold(
          appBar: AppBar(
            title: const Text('SSH Keychain', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
            actions: [
              IconButton(
                icon: const Icon(Icons.upload_file_outlined, color: AppTheme.textPrimary),
                tooltip: 'Import PEM Key',
                onPressed: () => _showImportDialog(context),
              ),
              IconButton(
                icon: const Icon(Icons.add_circle_outline, color: AppTheme.emerald),
                tooltip: 'Generate Ed25519 Key',
                onPressed: () => _showGenerateDialog(context),
              ),
            ],
          ),
          body: vault.keys.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.vpn_key_outlined, size: 48, color: AppTheme.textMuted),
                        const SizedBox(height: 12),
                        const Text('No SSH keys in Keychain', style: TextStyle(fontWeight: FontWeight.bold)),
                        const SizedBox(height: 6),
                        const Text(
                          'Generate a new Ed25519 key pair or import an existing OpenSSH/RSA PEM key.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: AppTheme.textMuted, fontSize: 13),
                        ),
                        const SizedBox(height: 16),
                        Wrap(
                          spacing: 10,
                          runSpacing: 10,
                          alignment: WrapAlignment.center,
                          children: [
                            ElevatedButton.icon(
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppTheme.emerald,
                                foregroundColor: const Color(0xFF022C22),
                              ),
                              onPressed: () => _showGenerateDialog(context),
                              icon: const Icon(Icons.auto_fix_high),
                              label: const Text('Generate Ed25519'),
                            ),
                            OutlinedButton.icon(
                              onPressed: () => _showImportDialog(context),
                              icon: const Icon(Icons.file_open_outlined),
                              label: const Text('Import PEM'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                )
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: vault.keys.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (ctx, i) {
                    final key = vault.keys[i];
                    return Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                const Icon(Icons.key, size: 18, color: AppTheme.emerald),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(key.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: AppTheme.emerald.withValues(alpha: 0.15),
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                  child: Text(
                                    key.keyType.toUpperCase(),
                                    style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppTheme.emerald),
                                  ),
                                ),
                                IconButton(
                                  icon: const Icon(Icons.edit_outlined, size: 17, color: AppTheme.textMuted),
                                  onPressed: () => _showImportDialog(context, existing: key),
                                ),
                                IconButton(
                                  icon: const Icon(Icons.delete_outline, size: 17, color: Colors.redAccent),
                                  onPressed: () => vault.deleteKey(key.id),
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(
                              key.fingerprint,
                              style: const TextStyle(fontFamily: 'monospace', fontSize: 11, color: AppTheme.textMuted),
                            ),
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                OutlinedButton.icon(
                                  onPressed: () {
                                    Clipboard.setData(ClipboardData(text: key.publicKey));
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(content: Text('Public key copied to clipboard')),
                                    );
                                  },
                                  icon: const Icon(Icons.copy, size: 15),
                                  label: const Text('Copy Public Key', style: TextStyle(fontSize: 12)),
                                ),
                              ],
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
