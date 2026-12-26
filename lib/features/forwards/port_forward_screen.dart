import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/vault_models.dart';
import '../../data/services/port_forward_service.dart';
import '../../data/services/vault_storage_service.dart';

class PortForwardScreen extends StatefulWidget {
  final VaultStorageService vault;
  final PortForwardService forwardService;

  const PortForwardScreen({
    super.key,
    required this.vault,
    required this.forwardService,
  });

  @override
  State<PortForwardScreen> createState() => _PortForwardScreenState();
}

class _PortForwardScreenState extends State<PortForwardScreen> {
  String _formatBytes(int bytes) {
    if (bytes < 1024) return '$bytes B';
    if (bytes < 1024 * 1024) return '${(bytes / 1024).toStringAsFixed(1)} KB';
    return '${(bytes / (1024 * 1024)).toStringAsFixed(2)} MB';
  }

  void _openEditor([PortForwardRule? existing]) {
    if (widget.vault.hosts.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please add an SSH Host first before creating a tunnel.')),
      );
      return;
    }

    final nameCtrl = TextEditingController(text: existing?.name ?? '');
    final localPortCtrl = TextEditingController(text: (existing?.localPort ?? 8080).toString());
    final remoteHostCtrl = TextEditingController(text: existing?.remoteHost ?? '127.0.0.1');
    final remotePortCtrl = TextEditingController(text: (existing?.remotePort ?? 80).toString());
    String selectedHostId = existing?.hostId ?? widget.vault.hosts.first.id;
    if (!widget.vault.hosts.any((h) => h.id == selectedHostId)) {
      selectedHostId = widget.vault.hosts.first.id;
    }
    String forwardType = existing?.forwardType ?? 'local';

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
                  existing == null ? 'New Port Forward Rule' : 'Edit Port Forward Rule',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Tunnel Name (e.g. Postgres / Web)'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  isExpanded: true,
                  initialValue: selectedHostId,
                  decoration: const InputDecoration(labelText: 'Via SSH Host'),
                  items: widget.vault.hosts
                      .map((h) => DropdownMenuItem(
                            value: h.id,
                            child: Text('${h.name} (${h.hostname})', overflow: TextOverflow.ellipsis),
                          ))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setModalState(() => selectedHostId = v);
                  },
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  isExpanded: true,
                  initialValue: forwardType,
                  decoration: const InputDecoration(labelText: 'Forward Type'),
                  items: const [
                    DropdownMenuItem(value: 'local', child: Text('Local (-L) Remote -> Phone')),
                    DropdownMenuItem(value: 'remote', child: Text('Remote (-R) Phone -> Remote')),
                    DropdownMenuItem(value: 'dynamic', child: Text('Dynamic (-D) SOCKS5 Proxy')),
                  ],
                  onChanged: (v) {
                    if (v != null) setModalState(() => forwardType = v);
                  },
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: localPortCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Local Port'),
                      ),
                    ),
                    if (forwardType != 'dynamic') ...[
                      const SizedBox(width: 10),
                      Expanded(
                        child: TextField(
                          controller: remotePortCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(labelText: 'Remote Port'),
                        ),
                      ),
                    ],
                  ],
                ),
                if (forwardType == 'local') ...[
                  const SizedBox(height: 10),
                  TextField(
                    controller: remoteHostCtrl,
                    decoration: const InputDecoration(labelText: 'Target Host (from SSH server)'),
                  ),
                ],
                const SizedBox(height: 16),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.emerald,
                    foregroundColor: const Color(0xFF022C22),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  onPressed: () async {
                    final rule = PortForwardRule(
                      id: existing?.id ?? 'fwd-${DateTime.now().millisecondsSinceEpoch}',
                      name: nameCtrl.text.trim().isEmpty ? 'SSH Tunnel' : nameCtrl.text.trim(),
                      hostId: selectedHostId,
                      forwardType: forwardType,
                      localPort: int.tryParse(localPortCtrl.text.trim()) ?? 8080,
                      remoteHost: remoteHostCtrl.text.trim().isEmpty ? '127.0.0.1' : remoteHostCtrl.text.trim(),
                      remotePort: int.tryParse(remotePortCtrl.text.trim()) ?? 80,
                    );
                    await widget.vault.savePortForward(rule);
                    if (ctx.mounted) Navigator.pop(ctx);
                  },
                  child: const Text('Save Tunnel Rule', style: TextStyle(fontWeight: FontWeight.bold)),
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
      animation: Listenable.merge([widget.vault, widget.forwardService]),
      builder: (context, _) {
        return Scaffold(
          appBar: AppBar(
            title: const Text('Port Forwarding', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
            actions: [
              IconButton(
                icon: const Icon(Icons.add_circle_outline, color: AppTheme.emerald),
                tooltip: 'Add Tunnel',
                onPressed: () => _openEditor(),
              ),
            ],
          ),
          body: widget.vault.forwards.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.swap_horiz, size: 48, color: AppTheme.textMuted),
                        const SizedBox(height: 12),
                        const Text('No Port Forwarding rules', style: TextStyle(fontWeight: FontWeight.bold)),
                        const SizedBox(height: 6),
                        const Text(
                          'Create Local (-L), Remote (-R), or Dynamic SOCKS5 (-D) SSH tunnels directly from your phone.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: AppTheme.textMuted, fontSize: 13),
                        ),
                        const SizedBox(height: 16),
                        ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppTheme.emerald,
                            foregroundColor: const Color(0xFF022C22),
                          ),
                          onPressed: () => _openEditor(),
                          icon: const Icon(Icons.add),
                          label: const Text('Add Tunnel Rule'),
                        ),
                      ],
                    ),
                  ),
                )
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: widget.vault.forwards.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (ctx, i) {
                    final rule = widget.vault.forwards[i];
                    final running = widget.forwardService.isRunning(rule.id);
                    final st = widget.forwardService.getState(rule.id);
                    final hostName = widget.vault.hosts
                        .where((h) => h.id == rule.hostId)
                        .map((h) => h.name)
                        .firstOrNull ?? 'Unknown Host';

                    return Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Icon(
                                  running ? Icons.podcasts : Icons.swap_horiz,
                                  size: 18,
                                  color: running ? AppTheme.emerald : AppTheme.textMuted,
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(rule.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                                ),
                                Switch(
                                  value: running,
                                  activeThumbColor: AppTheme.emerald,
                                  onChanged: (_) async {
                                    try {
                                      await widget.forwardService.toggleRule(rule);
                                    } catch (e) {
                                      if (context.mounted) {
                                        ScaffoldMessenger.of(context).showSnackBar(
                                          SnackBar(content: Text('Tunnel error: $e'), backgroundColor: Colors.redAccent),
                                        );
                                      }
                                    }
                                  },
                                ),
                              ],
                            ),
                            Text(
                              '${rule.forwardType.toUpperCase()} • 127.0.0.1:${rule.localPort} ↔ ${rule.remoteHost}:${rule.remotePort} via $hostName',
                              style: const TextStyle(fontFamily: 'monospace', fontSize: 11, color: AppTheme.textMuted),
                            ),
                            if (running && st != null) ...[
                              const SizedBox(height: 8),
                              Text(
                                'Tx: ${_formatBytes(st.bytesSent)}   •   Rx: ${_formatBytes(st.bytesReceived)}',
                                style: const TextStyle(fontFamily: 'monospace', fontSize: 11, color: AppTheme.emerald),
                              ),
                            ],
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 8,
                              children: [
                                if (running && rule.forwardType == 'local')
                                  OutlinedButton.icon(
                                    onPressed: () => launchUrl(
                                      Uri.parse('http://127.0.0.1:${rule.localPort}'),
                                      mode: LaunchMode.externalApplication,
                                    ),
                                    icon: const Icon(Icons.open_in_browser, size: 15),
                                    label: const Text('Open Browser', style: TextStyle(fontSize: 12)),
                                  ),
                                OutlinedButton.icon(
                                  onPressed: () {
                                    final url = 'http://127.0.0.1:${rule.localPort}';
                                    Clipboard.setData(ClipboardData(text: url));
                                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Copied $url')));
                                  },
                                  icon: const Icon(Icons.copy, size: 15),
                                  label: const Text('Copy URL', style: TextStyle(fontSize: 12)),
                                ),
                                IconButton(
                                  icon: const Icon(Icons.edit_outlined, size: 17, color: AppTheme.textMuted),
                                  onPressed: running ? null : () => _openEditor(rule),
                                ),
                                IconButton(
                                  icon: const Icon(Icons.delete_outline, size: 17, color: Colors.redAccent),
                                  onPressed: () async {
                                    await widget.forwardService.stopRule(rule.id);
                                    await widget.vault.deletePortForward(rule.id);
                                  },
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
