import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/vault_models.dart';
import '../../data/services/vault_storage_service.dart';
import '../../data/services/wifi_sync_service.dart';

class WifiSyncScreen extends StatefulWidget {
  final VaultStorageService vault;
  final WifiSyncService syncService;
  const WifiSyncScreen({super.key, required this.vault, required this.syncService});

  @override
  State<WifiSyncScreen> createState() => _WifiSyncScreenState();
}

class _WifiSyncScreenState extends State<WifiSyncScreen> {
  WifiSyncService get _syncService => widget.syncService;
  final TextEditingController _endpointCtrl = TextEditingController();
  final TextEditingController _pinCtrl = TextEditingController();
  final Map<String, LinkedDeviceStatusCheck> _checkMap = {};
  int _modeTab = 0; // 0 = Linked Devices, 1 = Pair New Device
  bool _busy = false;
  bool _checkingAll = false;
  String? _statusMsg;
  bool _isError = false;

  @override
  void initState() {
    super.initState();
    _checkAllDevices();
  }

  String _formatSyncError(Object e) {
    final raw = e.toString();
    if (raw.contains('SocketException') || raw.contains('No route to host') || raw.contains('timed out')) {
      return 'Sync failed: $raw\nTip: Use a Mobile Hotspot or private Wi-Fi (some routers block device-to-device TCP) and ensure Desktop Firewall allows port 42890.';
    }
    return 'Sync failed: $raw';
  }

  Future<void> _checkAllDevices() async {
    if (widget.vault.linkedDevices.isEmpty) return;
    setState(() => _checkingAll = true);
    for (final d in widget.vault.linkedDevices) {
      final res = await _syncService.checkLinkedDevice(d);
      if (mounted) {
        setState(() => _checkMap[d.deviceId] = res);
      }
    }
    if (mounted) setState(() => _checkingAll = false);
  }

  Future<void> _syncLinkedDevice(LinkedDeviceItem dev) async {
    setState(() {
      _busy = true;
      _statusMsg = 'Syncing with ${dev.deviceName}...';
      _isError = false;
    });
    try {
      final res = await _syncService.syncWithLinkedDevice(dev);
      await _checkAllDevices();
      if (mounted) {
        setState(() {
          _busy = false;
          _isError = false;
          _statusMsg = 'Synced with ${dev.deviceName} (${res.mergedCount} items merged).';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _busy = false;
          _isError = true;
          _statusMsg = _formatSyncError(e);
        });
      }
    }
  }

  Future<void> _editDeviceName() async {
    final ctrl = TextEditingController(text: widget.vault.deviceIdentity.deviceName);
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.bgCard,
        title: const Text('Edit Device Name'),
        content: TextField(
          controller: ctrl,
          autofocus: true,
          decoration: const InputDecoration(labelText: 'Device Name'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Save')),
        ],
      ),
    );
    if (ok == true && ctrl.text.trim().isNotEmpty) {
      await widget.vault.updateDeviceName(ctrl.text.trim());
    }
  }

  Future<void> _performPinSync() async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _statusMsg = 'Pairing with Desktop via PIN...';
      _isError = false;
    });

    try {
      final res = await _syncService.exchangeWithPin(_endpointCtrl.text, _pinCtrl.text);
      await _checkAllDevices();
      if (mounted) {
        setState(() {
          _busy = false;
          _isError = false;
          _modeTab = 0;
          _statusMsg = 'Paired with ${res.peerHost} (${res.mergedCount} items merged).';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _busy = false;
          _isError = true;
          _statusMsg = _formatSyncError(e);
        });
      }
    }
  }

  @override
  void dispose() {
    _endpointCtrl.dispose();
    _pinCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Listenable.merge([_syncService, widget.vault]),
      builder: (context, _) {
        final srv = _syncService.serverStatus;
        final ident = widget.vault.deviceIdentity;
        final linked = widget.vault.linkedDevices;

        return Scaffold(
          appBar: AppBar(
            title: const Text('Linked Devices & Sync', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
            actions: [
              IconButton(
                icon: _checkingAll
                    ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                    : const Icon(Icons.refresh),
                tooltip: 'Check Status & Sync',
                onPressed: _checkingAll ? null : _checkAllDevices,
              ),
            ],
          ),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // This Device Identity Card
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Row(
                      children: [
                        const Icon(Icons.smartphone, color: AppTheme.emerald, size: 28),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(ident.deviceName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                              Text(
                                srv.active
                                    ? 'Host ON • ${srv.host}:${srv.port} (PIN ${srv.pin})'
                                    : 'ID: ${ident.deviceId.substring(0, ident.deviceId.length.clamp(0, 12))}... • Host OFF',
                                style: TextStyle(
                                  fontFamily: 'monospace',
                                  fontSize: 11,
                                  color: srv.active ? AppTheme.emerald : AppTheme.textMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Switch(
                          value: srv.active,
                          activeThumbColor: AppTheme.emerald,
                          onChanged: (on) => on ? _syncService.startServer() : _syncService.stopServer(),
                        ),
                        IconButton(
                          icon: const Icon(Icons.edit_outlined, size: 18),
                          onPressed: _editDeviceName,
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                SegmentedButton<int>(
                  segments: [
                    ButtonSegment(
                      value: 0,
                      icon: const Icon(Icons.devices),
                      label: Text('Linked (${linked.length})'),
                    ),
                    const ButtonSegment(
                      value: 1,
                      icon: Icon(Icons.link),
                      label: Text('Pair Device'),
                    ),
                  ],
                  selected: {_modeTab},
                  onSelectionChanged: (s) => setState(() => _modeTab = s.first),
                ),
                const SizedBox(height: 14),
                if (_statusMsg != null) ...[
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: (_isError ? Colors.redAccent : AppTheme.emerald).withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: (_isError ? Colors.redAccent : AppTheme.emerald).withValues(alpha: 0.4)),
                    ),
                    child: Text(
                      _statusMsg!,
                      style: TextStyle(color: _isError ? Colors.redAccent : AppTheme.emerald, fontSize: 12),
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                if (_modeTab == 0) ...[
                  if (linked.isEmpty)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          children: [
                            const Icon(Icons.link_off, size: 42, color: AppTheme.textMuted),
                            const SizedBox(height: 10),
                            const Text('No Linked Devices', style: TextStyle(fontWeight: FontWeight.bold)),
                            const SizedBox(height: 6),
                            const Text(
                              'Pair once with OpTerm Desktop via IP:Port + PIN, then check status and sync in one tap.',
                              textAlign: TextAlign.center,
                              style: TextStyle(color: AppTheme.textMuted, fontSize: 12),
                            ),
                            const SizedBox(height: 14),
                            ElevatedButton.icon(
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppTheme.emerald,
                                foregroundColor: const Color(0xFF022C22),
                              ),
                              onPressed: () => setState(() => _modeTab = 1),
                              icon: const Icon(Icons.add_link),
                              label: const Text('Pair New Device'),
                            ),
                          ],
                        ),
                      ),
                    )
                  else
                    ...linked.map((dev) {
                      final st = _checkMap[dev.deviceId];
                      final isOnline = st?.online == true;
                      final isInSync = st?.inSync == true;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: Card(
                          child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    const Icon(Icons.laptop, color: AppTheme.emerald),
                                    const SizedBox(width: 10),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(dev.deviceName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                                          Text(
                                            '${dev.lastIp}:${dev.port} • ${dev.platform.toUpperCase()}',
                                            style: const TextStyle(fontFamily: 'monospace', fontSize: 11, color: AppTheme.textMuted),
                                          ),
                                        ],
                                      ),
                                    ),
                                    IconButton(
                                      icon: const Icon(Icons.delete_outline, size: 18, color: Colors.redAccent),
                                      onPressed: () => widget.vault.deleteLinkedDevice(dev.deviceId),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                Row(
                                  children: [
                                    Expanded(
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                        decoration: BoxDecoration(
                                          color: AppTheme.bgCanvas,
                                          borderRadius: BorderRadius.circular(8),
                                          border: Border.all(color: AppTheme.borderSubtle),
                                        ),
                                        child: Text(
                                          isOnline ? '● Online' : '○ Offline',
                                          style: TextStyle(
                                            fontFamily: 'monospace',
                                            fontSize: 11,
                                            color: isOnline ? AppTheme.emerald : AppTheme.textMuted,
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                        decoration: BoxDecoration(
                                          color: AppTheme.bgCanvas,
                                          borderRadius: BorderRadius.circular(8),
                                          border: Border.all(color: AppTheme.borderSubtle),
                                        ),
                                        child: Text(
                                          !isOnline
                                              ? 'Sync: Unknown'
                                              : (isInSync ? '✓ In Sync' : '↑ Changes'),
                                          style: TextStyle(
                                            fontFamily: 'monospace',
                                            fontSize: 11,
                                            color: !isOnline
                                                ? AppTheme.textMuted
                                                : (isInSync ? AppTheme.emerald : Colors.amber),
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.end,
                                  children: [
                                    ElevatedButton.icon(
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: AppTheme.emerald,
                                        foregroundColor: const Color(0xFF022C22),
                                      ),
                                      onPressed: (_busy || !isOnline) ? null : () => _syncLinkedDevice(dev),
                                      icon: const Icon(Icons.sync, size: 17),
                                      label: const Text('Sync Now', style: TextStyle(fontWeight: FontWeight.bold)),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }),
                ] else ...[
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text('1. Connect by Desktop IP:Port + PIN', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                          const SizedBox(height: 4),
                          const Text(
                            'Turn ON Sync Listener on OpTerm Desktop, then enter its IP:Port and 6-digit TOTP PIN (protected with X25519).',
                            style: TextStyle(color: AppTheme.textMuted, fontSize: 12),
                          ),
                          const SizedBox(height: 10),
                          TextField(
                            controller: _endpointCtrl,
                            decoration: const InputDecoration(labelText: 'Desktop IP:Port (e.g. 192.168.1.10:42890)', isDense: true),
                          ),
                          const SizedBox(height: 10),
                          TextField(
                            controller: _pinCtrl,
                            keyboardType: TextInputType.number,
                            maxLength: 6,
                            decoration: const InputDecoration(labelText: '6-Digit TOTP PIN', isDense: true),
                          ),
                          const SizedBox(height: 8),
                          ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppTheme.emerald,
                              foregroundColor: const Color(0xFF022C22),
                              padding: const EdgeInsets.symmetric(vertical: 12),
                            ),
                            onPressed: _busy ? null : _performPinSync,
                            icon: const Icon(Icons.link),
                            label: const Text('Pair & Sync via PIN', style: TextStyle(fontWeight: FontWeight.bold)),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text('2. Host Pairing Server on Mobile', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                          const SizedBox(height: 6),
                          const Text(
                            'Port 42890 stays closed by default. Turn ON when pairing from OpTerm Desktop > Linked Devices.',
                            style: TextStyle(color: AppTheme.textMuted, fontSize: 12),
                          ),
                          const SizedBox(height: 12),
                          if (!srv.active)
                            ElevatedButton.icon(
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppTheme.emerald,
                                foregroundColor: const Color(0xFF022C22),
                              ),
                              onPressed: () => _syncService.startServer(),
                              icon: const Icon(Icons.wifi_tethering),
                              label: const Text('Start Mobile Host'),
                            )
                          else ...[
                            Container(
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: AppTheme.bgCanvas,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: AppTheme.emerald.withValues(alpha: 0.4)),
                              ),
                              child: Column(
                                children: [
                                  Text(
                                    'Endpoint: ${srv.host}:${srv.port}',
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(fontFamily: 'monospace', color: AppTheme.emerald, fontWeight: FontWeight.bold),
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    'TOTP PIN (30s): ${srv.pin}  •  ${srv.totpRemaining}s',
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(fontFamily: 'monospace', color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 6),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(4),
                              child: LinearProgressIndicator(
                                value: (srv.totpRemaining / 30).clamp(0.0, 1.0),
                                minHeight: 4,
                                backgroundColor: AppTheme.borderSubtle,
                                valueColor: const AlwaysStoppedAnimation<Color>(AppTheme.emerald),
                              ),
                            ),
                            const SizedBox(height: 8),
                            OutlinedButton(
                              onPressed: () => _syncService.stopServer(),
                              child: const Text('Stop Mobile Host'),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}
