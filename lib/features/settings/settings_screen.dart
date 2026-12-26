import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/terminal_themes.dart';
import '../../data/services/vault_storage_service.dart';

class SettingsScreen extends StatelessWidget {
  final VaultStorageService vault;
  const SettingsScreen({super.key, required this.vault});

  Future<void> _openUrl(String url) async {
    await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: vault,
      builder: (context, _) {
        final s = vault.settings;
        return Scaffold(
          appBar: AppBar(
            title: const Text('Settings & Preferences', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          ),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              const Padding(
                padding: EdgeInsets.only(left: 4, bottom: 8),
                child: Text(
                  'TERMINAL APPEARANCE',
                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 1.1, color: AppTheme.textMuted),
                ),
              ),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      DropdownButtonFormField<String>(
                        isExpanded: true,
                        initialValue: optermTerminalThemes.containsKey(s.terminalThemeId) ? s.terminalThemeId : 'emerald',
                        decoration: const InputDecoration(labelText: 'Terminal Color Theme'),
                        items: optermTerminalThemes.values
                            .map((t) => DropdownMenuItem(value: t.id, child: Text(t.name)))
                            .toList(),
                        onChanged: (v) {
                          if (v != null) vault.updateSettings(s.copyWith(terminalThemeId: v));
                        },
                      ),
                      const SizedBox(height: 16),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Terminal Font Size', style: TextStyle(fontWeight: FontWeight.w600)),
                          Text('${s.fontSize.round()} px', style: const TextStyle(fontFamily: 'monospace', color: AppTheme.emerald)),
                        ],
                      ),
                      Slider(
                        value: s.fontSize.clamp(9.0, 24.0),
                        min: 9,
                        max: 24,
                        divisions: 15,
                        activeColor: AppTheme.emerald,
                        onChanged: (val) => vault.updateSettings(s.copyWith(fontSize: val)),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              const Padding(
                padding: EdgeInsets.only(left: 4, bottom: 8),
                child: Text(
                  'SSH & SECURITY',
                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 1.1, color: AppTheme.textMuted),
                ),
              ),
              Card(
                child: Column(
                  children: [
                    SwitchListTile(
                      title: const Text('Verify Host Key (Anti-MITM)'),
                      subtitle: const Text('Pin server SHA-256 fingerprints automatically (TOFU)'),
                      activeThumbColor: AppTheme.emerald,
                      value: s.verifyHostKey,
                      onChanged: (v) => vault.updateSettings(s.copyWith(verifyHostKey: v)),
                    ),
                    const Divider(height: 1),
                    ListTile(
                      title: const Text('SSH Keep-Alive Interval'),
                      subtitle: Text('Every ${s.keepAliveSeconds} seconds'),
                      trailing: DropdownButton<int>(
                        value: [10, 15, 30, 60].contains(s.keepAliveSeconds) ? s.keepAliveSeconds : 15,
                        items: const [
                          DropdownMenuItem(value: 10, child: Text('10s')),
                          DropdownMenuItem(value: 15, child: Text('15s')),
                          DropdownMenuItem(value: 30, child: Text('30s')),
                          DropdownMenuItem(value: 60, child: Text('60s')),
                        ],
                        onChanged: (v) {
                          if (v != null) vault.updateSettings(s.copyWith(keepAliveSeconds: v));
                        },
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              const Padding(
                padding: EdgeInsets.only(left: 4, bottom: 8),
                child: Text(
                  'TENTANG APLIKASI / ABOUT OPTERM',
                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 1.1, color: AppTheme.textMuted),
                ),
              ),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Image.asset('assets/logo.png', width: 46, height: 46),
                      const SizedBox(width: 14),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('OpTerm by Zefoton', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                            Text('Version 1.0.2 • Flutter Edition', style: TextStyle(color: AppTheme.emerald, fontFamily: 'monospace', fontSize: 12)),
                            Text('Engineered by Zefoton Technologies (GPL-3.0)', style: TextStyle(color: AppTheme.textMuted, fontSize: 12)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Card(
                child: Column(
                  children: [
                    ListTile(
                      leading: const Icon(Icons.email_outlined, color: AppTheme.emerald),
                      title: const Text('Official Support'),
                      subtitle: const Text('support@zefoton.com', style: TextStyle(fontFamily: 'monospace')),
                      trailing: IconButton(
                        icon: const Icon(Icons.copy, size: 18),
                        onPressed: () {
                          Clipboard.setData(const ClipboardData(text: 'support@zefoton.com'));
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Copied support@zefoton.com')),
                          );
                        },
                      ),
                      onTap: () => _openUrl('mailto:support@zefoton.com'),
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: const Icon(Icons.open_in_new, color: AppTheme.emerald),
                      title: const Text('GitHub Repository'),
                      subtitle: const Text('https://github.com/zefoton/opterm', style: TextStyle(fontFamily: 'monospace', fontSize: 12)),
                      trailing: IconButton(
                        icon: const Icon(Icons.copy, size: 18),
                        onPressed: () {
                          Clipboard.setData(const ClipboardData(text: 'https://github.com/zefoton/opterm'));
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Copied GitHub URL')),
                          );
                        },
                      ),
                      onTap: () => _openUrl('https://github.com/zefoton/opterm'),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
