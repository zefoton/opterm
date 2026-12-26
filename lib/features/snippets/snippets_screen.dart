import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/vault_models.dart';
import '../../data/services/vault_storage_service.dart';

class SnippetsScreen extends StatelessWidget {
  final VaultStorageService vault;
  final void Function(String command)? onRunSnippet;

  const SnippetsScreen({
    super.key,
    required this.vault,
    this.onRunSnippet,
  });

  void _openEditor(BuildContext context, [SnippetItem? existing]) {
    final titleCtrl = TextEditingController(text: existing?.title ?? '');
    final cmdCtrl = TextEditingController(text: existing?.command ?? '');
    final descCtrl = TextEditingController(text: existing?.description ?? '');

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => Padding(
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
                existing == null ? 'New Command Snippet' : 'Edit Command Snippet',
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: titleCtrl,
                decoration: const InputDecoration(labelText: 'Title'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: cmdCtrl,
                maxLines: 3,
                style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
                decoration: const InputDecoration(labelText: 'Command', alignLabelWithHint: true),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: descCtrl,
                decoration: const InputDecoration(labelText: 'Description (Optional)'),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.emerald,
                  foregroundColor: const Color(0xFF022C22),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                onPressed: () async {
                  if (titleCtrl.text.trim().isEmpty || cmdCtrl.text.trim().isEmpty) return;
                  final item = SnippetItem(
                    id: existing?.id ?? 'snip-${DateTime.now().millisecondsSinceEpoch}',
                    title: titleCtrl.text.trim(),
                    command: cmdCtrl.text.trim(),
                    description: descCtrl.text.trim().isEmpty ? null : descCtrl.text.trim(),
                  );
                  await vault.saveSnippet(item);
                  if (ctx.mounted) Navigator.pop(ctx);
                },
                child: const Text('Save Snippet', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ],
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
            title: const Text('Command Snippets', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
            actions: [
              IconButton(
                icon: const Icon(Icons.add_circle_outline, color: AppTheme.emerald),
                onPressed: () => _openEditor(context),
              ),
            ],
          ),
          body: vault.snippets.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.code, size: 48, color: AppTheme.textMuted),
                        const SizedBox(height: 12),
                        const Text('No saved command snippets', style: TextStyle(fontWeight: FontWeight.bold)),
                        const SizedBox(height: 16),
                        ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppTheme.emerald,
                            foregroundColor: const Color(0xFF022C22),
                          ),
                          onPressed: () => _openEditor(context),
                          icon: const Icon(Icons.add),
                          label: const Text('Add Snippet'),
                        ),
                      ],
                    ),
                  ),
                )
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: vault.snippets.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (ctx, i) {
                    final s = vault.snippets[i];
                    return Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(s.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                                ),
                                IconButton(
                                  icon: const Icon(Icons.edit_outlined, size: 17, color: AppTheme.textMuted),
                                  onPressed: () => _openEditor(context, s),
                                ),
                                IconButton(
                                  icon: const Icon(Icons.delete_outline, size: 17, color: Colors.redAccent),
                                  onPressed: () => vault.deleteSnippet(s.id),
                                ),
                              ],
                            ),
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: AppTheme.bgCanvas,
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: AppTheme.borderSubtle),
                              ),
                              child: Text(
                                s.command,
                                style: const TextStyle(fontFamily: 'monospace', fontSize: 12, color: AppTheme.emerald),
                              ),
                            ),
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                OutlinedButton.icon(
                                  onPressed: () {
                                    Clipboard.setData(ClipboardData(text: s.command));
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(content: Text('Command copied')),
                                    );
                                  },
                                  icon: const Icon(Icons.copy, size: 15),
                                  label: const Text('Copy', style: TextStyle(fontSize: 12)),
                                ),
                                if (onRunSnippet != null) ...[
                                  const SizedBox(width: 8),
                                  ElevatedButton.icon(
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: AppTheme.emerald,
                                      foregroundColor: const Color(0xFF022C22),
                                    ),
                                    onPressed: () => onRunSnippet!(s.command),
                                    icon: const Icon(Icons.play_arrow, size: 16),
                                    label: const Text('Run in Terminal', style: TextStyle(fontSize: 12)),
                                  ),
                                ],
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
