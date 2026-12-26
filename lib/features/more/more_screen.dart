import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../data/services/vault_storage_service.dart';
import '../../data/services/wifi_sync_service.dart';
import '../settings/settings_screen.dart';
import '../sync/wifi_sync_screen.dart';

class MoreScreen extends StatelessWidget {
  final VaultStorageService vault;
  final WifiSyncService syncService;
  const MoreScreen({super.key, required this.vault, required this.syncService});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('More', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.devices_other, color: AppTheme.emerald),
                  title: const Text('Linked Devices & Sync', style: TextStyle(fontWeight: FontWeight.bold)),
                  subtitle: const Text('Device identity, status check & 1-tap LAN sync'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => WifiSyncScreen(vault: vault, syncService: syncService)),
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.tune, color: AppTheme.emerald),
                  title: const Text('Settings & Preferences', style: TextStyle(fontWeight: FontWeight.bold)),
                  subtitle: const Text('Terminal themes, font size, security & About OpTerm'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => SettingsScreen(vault: vault)),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
