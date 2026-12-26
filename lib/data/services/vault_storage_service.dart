import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'package:cryptography/cryptography.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/vault_models.dart';

class VaultStorageService extends ChangeNotifier {
  static const _storageKey = 'opterm_mobile_vault_v1';
  static const _settingsKey = 'opterm_mobile_settings_v1';
  static const _deviceIdentityKey = 'opterm_mobile_device_identity_v1';
  static const _linkedDevicesKey = 'opterm_mobile_linked_devices_v1';
  final FlutterSecureStorage _secureStorage = const FlutterSecureStorage();
  final bool inMemory;

  VaultStorageService({this.inMemory = false});

  List<HostConfig> hosts = [];
  List<HostGroup> groups = [];
  List<SshKeyItem> keys = [];
  List<SnippetItem> snippets = [];
  List<KnownHostItem> knownHosts = [];
  List<Map<String, dynamic>> workspaces = [];
  List<PortForwardRule> forwards = [];
  List<LinkedDeviceItem> linkedDevices = [];
  DeviceIdentity deviceIdentity = const DeviceIdentity(
    deviceId: 'mobile-init',
    deviceName: 'OpTerm Mobile',
    platform: 'android',
  );
  MobileSettings settings = const MobileSettings();
  bool loaded = false;

  String _generateUuid() {
    final rnd = Random.secure();
    final bytes = List<int>.generate(16, (_) => rnd.nextInt(256));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    final hex = bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
    return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
  }

  Future<void> load() async {
    try {
      if (!inMemory) {
        final raw = await _secureStorage.read(key: _storageKey);
        if (raw != null && raw.isNotEmpty) {
          final decoded = jsonDecode(raw) as Map<String, dynamic>;
          final payload = SyncVaultPayload.fromJson(decoded);
          hosts = payload.hosts;
          groups = payload.groups;
          keys = payload.keys;
          snippets = payload.snippets;
          knownHosts = payload.knownHosts;
          workspaces = payload.workspaces;
          forwards = payload.forwards;
        }

        final linkedRaw = await _secureStorage.read(key: _linkedDevicesKey);
        if (linkedRaw != null && linkedRaw.isNotEmpty) {
          final list = jsonDecode(linkedRaw) as List;
          linkedDevices = list
              .map((e) => LinkedDeviceItem.fromJson(Map<String, dynamic>.from(e as Map)))
              .toList();
        }

        final prefs = await SharedPreferences.getInstance();
        final settingsRaw = prefs.getString(_settingsKey);
        if (settingsRaw != null && settingsRaw.isNotEmpty) {
          settings = MobileSettings.fromJson(jsonDecode(settingsRaw) as Map<String, dynamic>);
        }

        final identRaw = prefs.getString(_deviceIdentityKey);
        if (identRaw != null && identRaw.isNotEmpty) {
          deviceIdentity = DeviceIdentity.fromJson(jsonDecode(identRaw) as Map<String, dynamic>);
        } else {
          final localName = Platform.localHostname.isNotEmpty
              ? '${Platform.localHostname} (Mobile)'
              : 'OpTerm Mobile';
          deviceIdentity = DeviceIdentity(
            deviceId: _generateUuid(),
            deviceName: localName,
            platform: Platform.isIOS ? 'ios' : 'android',
          );
          await prefs.setString(_deviceIdentityKey, jsonEncode(deviceIdentity.toJson()));
        }
      }
    } catch (_) {
      // Initialize clean empty vault
    } finally {
      loaded = true;
      notifyListeners();
    }
  }

  Future<void> updateDeviceName(String name) async {
    final trimmed = name.trim();
    if (trimmed.isEmpty) return;
    deviceIdentity = deviceIdentity.copyWith(deviceName: trimmed);
    if (!inMemory) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_deviceIdentityKey, jsonEncode(deviceIdentity.toJson()));
    }
    notifyListeners();
  }

  Future<void> saveLinkedDevice(LinkedDeviceItem item) async {
    final idx = linkedDevices.indexWhere((d) => d.deviceId == item.deviceId);
    if (idx >= 0) {
      linkedDevices[idx] = item;
    } else {
      linkedDevices.add(item);
    }
    if (!inMemory) {
      await _secureStorage.write(
        key: _linkedDevicesKey,
        value: jsonEncode(linkedDevices.map((e) => e.toJson()).toList()),
      );
    }
    notifyListeners();
  }

  Future<void> deleteLinkedDevice(String deviceId) async {
    linkedDevices.removeWhere((d) => d.deviceId == deviceId);
    if (!inMemory) {
      await _secureStorage.write(
        key: _linkedDevicesKey,
        value: jsonEncode(linkedDevices.map((e) => e.toJson()).toList()),
      );
    }
    notifyListeners();
  }

  Future<String> computeVaultHash() async {
    final bytes = utf8.encode(jsonEncode(exportSyncPayload().toJson()));
    final digest = await Sha256().hash(bytes);
    return digest.bytes.take(16).map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  }

  Future<void> _persist() async {
    if (!inMemory) {
      final payload = exportSyncPayload();
      await _secureStorage.write(key: _storageKey, value: jsonEncode(payload.toJson()));
    }
    notifyListeners();
  }

  Future<void> updateSettings(MobileSettings next) async {
    settings = next;
    if (!inMemory) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_settingsKey, jsonEncode(settings.toJson()));
    }
    notifyListeners();
  }

  SyncVaultPayload exportSyncPayload() {
    return SyncVaultPayload(
      hosts: List<HostConfig>.from(hosts),
      groups: List<HostGroup>.from(groups),
      keys: List<SshKeyItem>.from(keys),
      snippets: List<SnippetItem>.from(snippets),
      knownHosts: List<KnownHostItem>.from(knownHosts),
      workspaces: List<Map<String, dynamic>>.from(workspaces),
      forwards: List<PortForwardRule>.from(forwards),
    );
  }

  Future<void> saveHost(HostConfig host) async {
    final idx = hosts.indexWhere((h) => h.id == host.id);
    if (idx >= 0) {
      hosts[idx] = host;
    } else {
      hosts.add(host);
    }
    await _persist();
  }

  Future<void> deleteHost(String id) async {
    hosts.removeWhere((h) => h.id == id);
    await _persist();
  }

  Future<void> saveGroup(HostGroup group) async {
    final idx = groups.indexWhere((g) => g.id == group.id);
    if (idx >= 0) {
      groups[idx] = group;
    } else {
      groups.add(group);
    }
    await _persist();
  }

  Future<void> deleteGroup(String id) async {
    groups.removeWhere((g) => g.id == id);
    await _persist();
  }

  Future<void> saveKey(SshKeyItem item) async {
    final idx = keys.indexWhere((k) => k.id == item.id);
    if (idx >= 0) {
      keys[idx] = item;
    } else {
      keys.add(item);
    }
    await _persist();
  }

  Future<void> deleteKey(String id) async {
    keys.removeWhere((k) => k.id == id);
    await _persist();
  }

  Future<void> saveSnippet(SnippetItem item) async {
    final idx = snippets.indexWhere((s) => s.id == item.id);
    if (idx >= 0) {
      snippets[idx] = item;
    } else {
      snippets.add(item);
    }
    await _persist();
  }

  Future<void> deleteSnippet(String id) async {
    snippets.removeWhere((s) => s.id == id);
    await _persist();
  }

  Future<void> savePortForward(PortForwardRule rule) async {
    final idx = forwards.indexWhere((f) => f.id == rule.id);
    if (idx >= 0) {
      forwards[idx] = rule;
    } else {
      forwards.add(rule);
    }
    await _persist();
  }

  Future<void> deletePortForward(String id) async {
    forwards.removeWhere((f) => f.id == id);
    await _persist();
  }

  Future<void> saveKnownHost(KnownHostItem item) async {
    final normType = item.keyType.toLowerCase();
    final idx = knownHosts.indexWhere(
      (k) =>
          k.hostname == item.hostname &&
          k.port == item.port &&
          k.keyType.toLowerCase() == normType,
    );
    if (idx >= 0) {
      knownHosts[idx] = item;
    } else {
      knownHosts.add(item);
    }
    await _persist();
  }

  Future<void> deleteKnownHost(String id) async {
    knownHosts.removeWhere((k) => k.id == id);
    await _persist();
  }

  Future<int> mergeSyncPayload(SyncVaultPayload remote) async {
    int merged = 0;

    final groupIds = groups.map((g) => g.id).toSet();
    for (final g in remote.groups) {
      if (!groupIds.contains(g.id)) {
        groups.add(g);
        merged++;
      }
    }

    final keyIds = keys.map((k) => k.id).toSet();
    for (final k in remote.keys) {
      if (!keyIds.contains(k.id)) {
        keys.add(k);
        merged++;
      }
    }

    for (final rh in remote.hosts) {
      final idx = hosts.indexWhere((h) => h.id == rh.id);
      if (idx < 0) {
        hosts.add(rh);
        merged++;
      } else if (rh.updatedAt.compareTo(hosts[idx].updatedAt) > 0) {
        hosts[idx] = rh;
        merged++;
      }
    }

    final snippetIds = snippets.map((s) => s.id).toSet();
    for (final s in remote.snippets) {
      if (!snippetIds.contains(s.id)) {
        snippets.add(s);
        merged++;
      }
    }

    for (final rk in remote.knownHosts) {
      final exists = knownHosts.any(
        (k) =>
            k.hostname == rk.hostname &&
            k.port == rk.port &&
            k.keyType.toLowerCase() == rk.keyType.toLowerCase(),
      );
      if (!exists) {
        knownHosts.add(rk);
        merged++;
      }
    }

    final wsIds = workspaces.map((w) => w['id']?.toString()).toSet();
    for (final w in remote.workspaces) {
      if (!wsIds.contains(w['id']?.toString())) {
        workspaces.add(w);
        merged++;
      }
    }

    final fwdIds = forwards.map((f) => f.id).toSet();
    for (final f in remote.forwards) {
      if (!fwdIds.contains(f.id)) {
        forwards.add(f);
        merged++;
      }
    }

    if (merged > 0) {
      await _persist();
    }
    return merged;
  }
}
