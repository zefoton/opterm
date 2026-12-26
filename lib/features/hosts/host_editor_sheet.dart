import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/os_distro_icon.dart';
import '../../data/models/vault_models.dart';
import '../../data/services/vault_storage_service.dart';

Future<HostConfig?> showHostEditorSheet(
  BuildContext context,
  VaultStorageService vault, {
  HostConfig? existing,
}) async {
  final nameCtrl = TextEditingController(text: existing?.name ?? '');
  final hostCtrl = TextEditingController(text: existing?.hostname ?? '');
  final portCtrl = TextEditingController(text: (existing?.port ?? 22).toString());
  final userCtrl = TextEditingController(text: existing?.username ?? 'root');
  final passCtrl = TextEditingController(text: existing?.password ?? '');
  final passphraseCtrl = TextEditingController(text: existing?.passphrase ?? '');
  final scriptCtrl = TextEditingController(text: existing?.startupScript ?? '');
  String? selectedKeyId = existing?.privateKeyId;
  String selectedOs = existing?.osDistro ?? 'ubuntu';
  bool obscurePass = true;

  if (selectedKeyId != null && !vault.keys.any((k) => k.id == selectedKeyId)) {
    selectedKeyId = null;
  }

  return showModalBottomSheet<HostConfig>(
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
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    existing == null ? 'New Server Host' : 'Edit Server Host',
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close, size: 20),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(labelText: 'Display Name (e.g. Production API)'),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    flex: 3,
                    child: TextField(
                      controller: hostCtrl,
                      decoration: const InputDecoration(labelText: 'Hostname / IP'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextField(
                      controller: portCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'Port'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                controller: userCtrl,
                decoration: const InputDecoration(labelText: 'Username'),
              ),
              const SizedBox(height: 10),
              DropdownButtonFormField<String>(
                isExpanded: true,
                initialValue: optermOsDistros.any((o) => o.id == selectedOs) ? selectedOs : 'linux',
                decoration: const InputDecoration(labelText: 'Operating System / Icon'),
                items: optermOsDistros
                    .map(
                      (o) => DropdownMenuItem<String>(
                        value: o.id,
                        child: Row(
                          children: [
                            OsDistroIcon(distro: o.id, size: 20),
                            const SizedBox(width: 10),
                            Text(o.label),
                          ],
                        ),
                      ),
                    )
                    .toList(),
                onChanged: (val) {
                  if (val != null) setModalState(() => selectedOs = val);
                },
              ),
              const SizedBox(height: 10),
              DropdownButtonFormField<String?>(
                isExpanded: true,
                initialValue: selectedKeyId,
                decoration: const InputDecoration(labelText: 'SSH Keychain (Optional)'),
                items: [
                  const DropdownMenuItem<String?>(
                    value: null,
                    child: Text('None (Use Password Auth)'),
                  ),
                  ...vault.keys.map(
                    (k) => DropdownMenuItem<String?>(
                      value: k.id,
                      child: Text('${k.name} (${k.keyType})'),
                    ),
                  ),
                ],
                onChanged: (val) => setModalState(() => selectedKeyId = val),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: selectedKeyId != null ? passphraseCtrl : passCtrl,
                obscureText: obscurePass,
                decoration: InputDecoration(
                  labelText: selectedKeyId != null ? 'Key Passphrase (if encrypted)' : 'SSH Password',
                  suffixIcon: IconButton(
                    icon: Icon(obscurePass ? Icons.visibility_off : Icons.visibility, size: 18),
                    onPressed: () => setModalState(() => obscurePass = !obscurePass),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: scriptCtrl,
                decoration: const InputDecoration(labelText: 'Startup Command (Optional)'),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.emerald,
                  foregroundColor: const Color(0xFF022C22),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                onPressed: () async {
                  if (nameCtrl.text.trim().isEmpty || hostCtrl.text.trim().isEmpty) return;
                  final now = DateTime.now().toUtc().toIso8601String();
                  final item = HostConfig(
                    id: existing?.id ?? 'host-${DateTime.now().millisecondsSinceEpoch}',
                    name: nameCtrl.text.trim(),
                    hostname: hostCtrl.text.trim(),
                    port: int.tryParse(portCtrl.text.trim()) ?? 22,
                    username: userCtrl.text.trim().isEmpty ? 'root' : userCtrl.text.trim(),
                    authType: selectedKeyId != null ? 'privateKey' : 'password',
                    password: selectedKeyId != null ? null : passCtrl.text,
                    privateKeyId: selectedKeyId,
                    passphrase: selectedKeyId != null ? passphraseCtrl.text : null,
                    groupId: existing?.groupId,
                    osDistro: selectedOs,
                    startupScript: scriptCtrl.text.trim().isEmpty ? null : scriptCtrl.text.trim(),
                    createdAt: existing?.createdAt ?? now,
                    updatedAt: now,
                  );
                  await vault.saveHost(item);
                  if (ctx.mounted) Navigator.pop(ctx, item);
                },
                child: const Text('Save Server Host', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}
