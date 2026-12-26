import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'package:cryptography/cryptography.dart';
import 'package:flutter/foundation.dart';
import '../models/vault_models.dart';
import 'vault_storage_service.dart';

class WifiSyncResult {
  final int mergedCount;
  final String peerHost;
  const WifiSyncResult({required this.mergedCount, required this.peerHost});
}

class LinkedDeviceStatusCheck {
  final String deviceId;
  final bool online;
  final bool inSync;
  final String? remoteDeviceName;
  final String? error;

  const LinkedDeviceStatusCheck({
    required this.deviceId,
    required this.online,
    required this.inSync,
    this.remoteDeviceName,
    this.error,
  });
}

class MobileSyncServerStatus {
  final bool active;
  final String host;
  final List<String> hosts;
  final int port;
  final String pin;
  final String qrPayload;
  final DateTime? lastSyncedAt;
  final int lastMergedCount;
  final int totpRemaining;

  const MobileSyncServerStatus({
    this.active = false,
    this.host = '',
    this.hosts = const [],
    this.port = 0,
    this.pin = '',
    this.qrPayload = '',
    this.lastSyncedAt,
    this.lastMergedCount = 0,
    this.totpRemaining = 30,
  });
}

class WifiSyncService extends ChangeNotifier {
  static const int defaultSyncPort = 42890;
  static const int pbkdf2Iterations = 100000;

  final VaultStorageService vault;
  WifiSyncService(this.vault);

  HttpServer? _server;
  Timer? _totpTimer;
  MobileSyncServerStatus serverStatus = const MobileSyncServerStatus();
  List<int> _qrKeyBytes = [];
  List<int> _totpSecret = [];
  List<int> _saltBytes = [];
  String _saltB64 = '';
  final Map<String, SimpleKeyPair> _ecdhKeys = {};
  int _lastStep = -1;
  int _failedAttempts = 0;

  Future<List<int>> _deriveEcdhPinKey(
    List<int> sharedSecret,
    String pin,
    List<int> salt,
  ) async {
    final pbkdf2 = Pbkdf2(
      macAlgorithm: Hmac.sha256(),
      iterations: pbkdf2Iterations,
      bits: 256,
    );
    final ikm = <int>[...sharedSecret, 0x3A, ...utf8.encode(pin.trim())];
    final secretKey = await pbkdf2.deriveKey(
      secretKey: SecretKey(ikm),
      nonce: salt,
    );
    return secretKey.extractBytes();
  }

  Future<String> _computeTotpPin(List<int> secret, int step) async {
    final hmac = Hmac.sha256();
    final stepBytes = ByteData(8)..setUint64(0, step, Endian.big);
    final mac = await hmac.calculateMac(
      stepBytes.buffer.asUint8List(),
      secretKey: SecretKey(secret),
    );
    final bytes = mac.bytes;
    final offset = bytes[bytes.length - 1] & 0x0f;
    final code = ((bytes[offset] & 0x7f) << 24) |
        ((bytes[offset + 1] & 0xff) << 16) |
        ((bytes[offset + 2] & 0xff) << 8) |
        (bytes[offset + 3] & 0xff);
    return (code % 1000000).toString().padLeft(6, '0');
  }

  (int, int) _currentTotpWindow() {
    final secs = DateTime.now().toUtc().millisecondsSinceEpoch ~/ 1000;
    return (secs ~/ 30, 30 - (secs % 30));
  }

  String _buildQrPayload(String host, List<String> hosts, int port, String pin) {
    return jsonEncode({
      'v': 1,
      'host': host,
      'hosts': hosts,
      'port': port,
      'pin': pin,
      'key': base64Encode(_qrKeyBytes),
      'deviceId': vault.deviceIdentity.deviceId,
      'deviceName': vault.deviceIdentity.deviceName,
      'platform': vault.deviceIdentity.platform,
    });
  }

  Future<List<String>> detectLanIps() async {
    final ips = <String>[];
    try {
      final interfaces = await NetworkInterface.list(
        type: InternetAddressType.IPv4,
        includeLinkLocal: false,
      );
      for (final iface in interfaces) {
        for (final addr in iface.addresses) {
          final ip = addr.address;
          if (!addr.isLoopback && !ip.startsWith('169.254.')) {
            ips.add(ip);
          }
        }
      }
    } catch (_) {}
    ips.sort((a, b) => _ipScore(b).compareTo(_ipScore(a)));
    return ips;
  }

  int _ipScore(String ip) {
    if (ip.startsWith('192.168.')) return 100;
    if (ip.startsWith('10.')) return 90;
    if (ip.startsWith('172.')) return 60;
    return 40;
  }

  Future<List<int>> _derivePinKey(String pin, List<int> salt) async {
    final pbkdf2 = Pbkdf2(
      macAlgorithm: Hmac.sha256(),
      iterations: pbkdf2Iterations,
      bits: 256,
    );
    final secretKey = await pbkdf2.deriveKey(
      secretKey: SecretKey(utf8.encode(pin.trim())),
      nonce: salt,
    );
    return secretKey.extractBytes();
  }

  Future<MobileSyncServerStatus> startServer() async {
    await stopServer();

    HttpServer server;
    try {
      server = await HttpServer.bind(InternetAddress.anyIPv4, defaultSyncPort);
    } catch (_) {
      server = await HttpServer.bind(InternetAddress.anyIPv4, 0);
    }

    final hosts = await detectLanIps();
    final primaryHost = hosts.isNotEmpty ? hosts.first : '127.0.0.1';
    final rnd = Random.secure();

    _qrKeyBytes = List<int>.generate(32, (_) => rnd.nextInt(256));
    _totpSecret = List<int>.generate(32, (_) => rnd.nextInt(256));
    _saltBytes = List<int>.generate(16, (_) => rnd.nextInt(256));
    _saltB64 = base64Encode(_saltBytes);
    final (step, remaining) = _currentTotpWindow();
    _lastStep = step;
    final pin = await _computeTotpPin(_totpSecret, step);
    _failedAttempts = 0;

    final qrPayload = _buildQrPayload(primaryHost, hosts, server.port, pin);

    _server = server;
    serverStatus = MobileSyncServerStatus(
      active: true,
      host: primaryHost,
      hosts: hosts,
      port: server.port,
      pin: pin,
      qrPayload: qrPayload,
      totpRemaining: remaining,
    );
    notifyListeners();

    _totpTimer = Timer.periodic(const Duration(seconds: 1), (_) async {
      if (_server == null || _totpSecret.isEmpty) return;
      final (curStep, curRem) = _currentTotpWindow();
      if (curStep != _lastStep) {
        _lastStep = curStep;
        final nextPin = await _computeTotpPin(_totpSecret, curStep);
        final nextQr = _buildQrPayload(
          serverStatus.host,
          serverStatus.hosts,
          serverStatus.port,
          nextPin,
        );
        serverStatus = MobileSyncServerStatus(
          active: serverStatus.active,
          host: serverStatus.host,
          hosts: serverStatus.hosts,
          port: serverStatus.port,
          pin: nextPin,
          qrPayload: nextQr,
          lastSyncedAt: serverStatus.lastSyncedAt,
          lastMergedCount: serverStatus.lastMergedCount,
          totpRemaining: curRem,
        );
      } else {
        serverStatus = MobileSyncServerStatus(
          active: serverStatus.active,
          host: serverStatus.host,
          hosts: serverStatus.hosts,
          port: serverStatus.port,
          pin: serverStatus.pin,
          qrPayload: serverStatus.qrPayload,
          lastSyncedAt: serverStatus.lastSyncedAt,
          lastMergedCount: serverStatus.lastMergedCount,
          totpRemaining: curRem,
        );
      }
      notifyListeners();
    });

    server.listen((HttpRequest req) async {
      await _handleHttpRequest(req);
    });

    return serverStatus;
  }

  Future<void> stopServer() async {
    _totpTimer?.cancel();
    _totpTimer = null;
    try {
      await _server?.close(force: true);
    } catch (_) {}
    _server = null;
    _qrKeyBytes = [];
    _totpSecret = [];
    _saltBytes = [];
    _saltB64 = '';
    _ecdhKeys.clear();
    _lastStep = -1;
    serverStatus = const MobileSyncServerStatus();
    notifyListeners();
  }

  Future<void> _handleHttpRequest(HttpRequest req) async {
    req.response.headers.set('Access-Control-Allow-Origin', '*');
    final remoteIp = req.connectionInfo?.remoteAddress.address ?? '';
    try {
      if (req.method == 'GET' && req.uri.path.startsWith('/sync/status')) {
        final vHash = await vault.computeVaultHash();
        final kp = await X25519().newKeyPair();
        final pub = await kp.extractPublicKey();
        final pubB64 = base64Encode(pub.bytes);
        if (_ecdhKeys.length >= 16) _ecdhKeys.clear();
        _ecdhKeys[pubB64] = kp;
        req.response.statusCode = HttpStatus.ok;
        req.response.headers.contentType = ContentType.json;
        req.response.write(jsonEncode({
          'app': 'opterm',
          'v': 1,
          'salt': _saltB64,
          'ecdhPub': pubB64,
          'deviceId': vault.deviceIdentity.deviceId,
          'deviceName': vault.deviceIdentity.deviceName,
          'platform': vault.deviceIdentity.platform,
          'vaultHash': vHash,
        }));
        await req.response.close();
        return;
      }

      if (req.method == 'POST' && req.uri.path == '/sync/exchange') {
        final rawBody = await utf8.decoder.bind(req).join();
        final body = jsonDecode(rawBody) as Map<String, dynamic>;
        final pin = body['pin']?.toString().trim() ?? '';
        final mode = body['mode']?.toString() ?? 'qr';
        final nonceB64 = body['nonce']?.toString() ?? '';
        final ctB64 = body['ciphertext']?.toString() ?? '';

        final (step, _) = _currentTotpWindow();
        final pinCurr = await _computeTotpPin(_totpSecret, step);
        final pinPrev = await _computeTotpPin(_totpSecret, step > 0 ? step - 1 : 0);

        if (pin != pinCurr && pin != pinPrev) {
          _failedAttempts++;
          req.response.statusCode = HttpStatus.forbidden;
          req.response.write('{"error":"Invalid or expired TOTP PIN"}');
          await req.response.close();
          if (_failedAttempts >= 5) await stopServer();
          return;
        }

        List<int> keyBytes;
        if (mode == 'pin') {
          final cliPubB64 = body['ecdhPub']?.toString() ?? '';
          final srvPubB64 = body['serverEcdhPub']?.toString() ?? '';
          if (cliPubB64.isNotEmpty && srvPubB64.isNotEmpty) {
            final srvKp = _ecdhKeys.remove(srvPubB64);
            if (srvKp == null) {
              req.response.statusCode = HttpStatus.forbidden;
              req.response.write('{"error":"ECDH session expired, please retry"}');
              await req.response.close();
              return;
            }
            final shared = await X25519().sharedSecretKey(
              keyPair: srvKp,
              remotePublicKey: SimplePublicKey(base64Decode(cliPubB64), type: KeyPairType.x25519),
            );
            final sharedBytes = await shared.extractBytes();
            keyBytes = await _deriveEcdhPinKey(sharedBytes, pin, _saltBytes);
          } else {
            keyBytes = await _derivePinKey(pin, _saltBytes);
          }
        } else {
          keyBytes = _qrKeyBytes;
        }
        final plainBytes = await _decryptAesGcm(keyBytes, nonceB64, ctB64);
        final remotePayload = SyncVaultPayload.fromJson(
          jsonDecode(utf8.decode(plainBytes)) as Map<String, dynamic>,
        );
        final mergedCount = await vault.mergeSyncPayload(remotePayload);

        final remoteDeviceId = body['deviceId']?.toString() ?? '';
        if (remoteDeviceId.isNotEmpty) {
          await vault.saveLinkedDevice(
            LinkedDeviceItem(
              deviceId: remoteDeviceId,
              deviceName: body['deviceName']?.toString().isNotEmpty == true
                  ? body['deviceName'].toString()
                  : 'OpTerm ($remoteIp)',
              platform: body['platform']?.toString() ?? 'desktop',
              lastIp: remoteIp,
              port: (body['listenPort'] as num?)?.toInt() ?? defaultSyncPort,
              sharedKey: base64Encode(keyBytes),
              lastSyncedAt: DateTime.now().toUtc().toIso8601String(),
              lastVaultHash: body['vaultHash']?.toString(),
            ),
          );
        }

        final mergedJson = utf8.encode(jsonEncode(vault.exportSyncPayload().toJson()));
        final encryptedResp = await _encryptAesGcm(keyBytes, mergedJson);
        final localHash = await vault.computeVaultHash();

        serverStatus = MobileSyncServerStatus(
          active: serverStatus.active,
          host: serverStatus.host,
          hosts: serverStatus.hosts,
          port: serverStatus.port,
          pin: serverStatus.pin,
          qrPayload: serverStatus.qrPayload,
          lastSyncedAt: DateTime.now(),
          lastMergedCount: mergedCount,
        );
        notifyListeners();

        req.response.statusCode = HttpStatus.ok;
        req.response.headers.contentType = ContentType.json;
        req.response.write(jsonEncode({
          'nonce': encryptedResp.$1,
          'ciphertext': encryptedResp.$2,
          'mergedCount': mergedCount,
          'deviceId': vault.deviceIdentity.deviceId,
          'deviceName': vault.deviceIdentity.deviceName,
          'platform': vault.deviceIdentity.platform,
          'vaultHash': localHash,
        }));
        await req.response.close();
        return;
      }

      if (req.method == 'POST' && req.uri.path == '/sync/linked-exchange') {
        final rawBody = await utf8.decoder.bind(req).join();
        final body = jsonDecode(rawBody) as Map<String, dynamic>;
        final remoteDeviceId = body['deviceId']?.toString() ?? '';
        final matched = vault.linkedDevices.where((d) => d.deviceId == remoteDeviceId).toList();
        if (matched.isEmpty) {
          req.response.statusCode = HttpStatus.forbidden;
          req.response.write('{"error":"Device is not linked"}');
          await req.response.close();
          return;
        }

        final dev = matched.first;
        final keyBytes = base64Decode(dev.sharedKey);
        final plainBytes = await _decryptAesGcm(
          keyBytes,
          body['nonce']?.toString() ?? '',
          body['ciphertext']?.toString() ?? '',
        );
        final remotePayload = SyncVaultPayload.fromJson(
          jsonDecode(utf8.decode(plainBytes)) as Map<String, dynamic>,
        );
        final mergedCount = await vault.mergeSyncPayload(remotePayload);

        await vault.saveLinkedDevice(
          dev.copyWith(
            lastIp: remoteIp.isNotEmpty ? remoteIp : dev.lastIp,
            port: (body['listenPort'] as num?)?.toInt() ?? dev.port,
            deviceName: body['deviceName']?.toString().isNotEmpty == true
                ? body['deviceName'].toString()
                : dev.deviceName,
            lastSyncedAt: DateTime.now().toUtc().toIso8601String(),
            lastVaultHash: body['vaultHash']?.toString() ?? dev.lastVaultHash,
          ),
        );

        final mergedJson = utf8.encode(jsonEncode(vault.exportSyncPayload().toJson()));
        final encryptedResp = await _encryptAesGcm(keyBytes, mergedJson);
        final localHash = await vault.computeVaultHash();

        req.response.statusCode = HttpStatus.ok;
        req.response.headers.contentType = ContentType.json;
        req.response.write(jsonEncode({
          'nonce': encryptedResp.$1,
          'ciphertext': encryptedResp.$2,
          'mergedCount': mergedCount,
          'deviceId': vault.deviceIdentity.deviceId,
          'deviceName': vault.deviceIdentity.deviceName,
          'platform': vault.deviceIdentity.platform,
          'vaultHash': localHash,
        }));
        await req.response.close();
        return;
      }

      req.response.statusCode = HttpStatus.notFound;
      await req.response.close();
    } catch (e) {
      req.response.statusCode = HttpStatus.badRequest;
      req.response.write(jsonEncode({'error': e.toString()}));
      await req.response.close();
    }
  }

  Future<LinkedDeviceStatusCheck> checkLinkedDevice(LinkedDeviceItem dev) async {
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 3);
    try {
      final req = await client.getUrl(Uri.parse('http://${dev.lastIp}:${dev.port}/sync/status'));
      final resp = await req.close().timeout(const Duration(seconds: 4));
      final body = await utf8.decoder.bind(resp).join();
      if (resp.statusCode != 200) {
        return LinkedDeviceStatusCheck(
          deviceId: dev.deviceId,
          online: false,
          inSync: false,
          error: 'HTTP ${resp.statusCode}',
        );
      }
      final json = jsonDecode(body) as Map<String, dynamic>;
      final remoteHash = json['vaultHash']?.toString() ?? '';
      final remoteName = json['deviceName']?.toString();
      final inSync = remoteHash.isNotEmpty && dev.lastVaultHash == remoteHash;
      if (remoteName != null && remoteName.isNotEmpty && remoteName != dev.deviceName) {
        await vault.saveLinkedDevice(dev.copyWith(deviceName: remoteName));
      }
      unawaited(_sendPresenceToPeer(dev));
      return LinkedDeviceStatusCheck(
        deviceId: dev.deviceId,
        online: true,
        inSync: inSync,
        remoteDeviceName: remoteName,
      );
    } catch (e) {
      return LinkedDeviceStatusCheck(
        deviceId: dev.deviceId,
        online: false,
        inSync: false,
        error: e.toString(),
      );
    } finally {
      client.close(force: true);
    }
  }

  Future<void> _sendPresenceToPeer(LinkedDeviceItem dev) async {
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 2);
    try {
      final keyBytes = base64Decode(dev.sharedKey);
      final localHash = await vault.computeVaultHash();
      final payloadBytes = utf8.encode(jsonEncode({
        'deviceName': vault.deviceIdentity.deviceName,
        'listenPort': serverStatus.active ? serverStatus.port : defaultSyncPort,
        'vaultHash': localHash,
      }));
      final enc = await _encryptAesGcm(keyBytes, payloadBytes);
      final bodyBytes = utf8.encode(jsonEncode({
        'deviceId': vault.deviceIdentity.deviceId,
        'nonce': enc.$1,
        'ciphertext': enc.$2,
      }));
      final req = await client.postUrl(Uri.parse('http://${dev.lastIp}:${dev.port}/sync/presence'));
      req.headers.contentType = ContentType.json;
      req.contentLength = bodyBytes.length;
      req.add(bodyBytes);
      final resp = await req.close().timeout(const Duration(seconds: 3));
      await resp.drain<void>();
    } catch (_) {
    } finally {
      client.close(force: true);
    }
  }

  Future<WifiSyncResult> syncWithLinkedDevice(LinkedDeviceItem dev) async {
    final keyBytes = base64Decode(dev.sharedKey);
    final localJsonBytes = utf8.encode(jsonEncode(vault.exportSyncPayload().toJson()));
    final encrypted = await _encryptAesGcm(keyBytes, localJsonBytes);
    final localHash = await vault.computeVaultHash();
    final listenPort = serverStatus.active ? serverStatus.port : defaultSyncPort;

    final reqBody = jsonEncode({
      'deviceId': vault.deviceIdentity.deviceId,
      'deviceName': vault.deviceIdentity.deviceName,
      'listenPort': listenPort,
      'nonce': encrypted.$1,
      'ciphertext': encrypted.$2,
      'vaultHash': localHash,
    });

    final client = HttpClient()..connectionTimeout = const Duration(seconds: 4);
    try {
      final reqBytes = utf8.encode(reqBody);
      final request = await client.postUrl(
        Uri.parse('http://${dev.lastIp}:${dev.port}/sync/linked-exchange'),
      );
      request.headers.contentType = ContentType.json;
      request.contentLength = reqBytes.length;
      request.add(reqBytes);
      final response = await request.close().timeout(const Duration(seconds: 10));
      final responseBody = await utf8.decoder.bind(response).join();
      if (response.statusCode != 200) {
        throw Exception('Sync rejected (${response.statusCode}): $responseBody');
      }
      final respJson = jsonDecode(responseBody) as Map<String, dynamic>;
      final plainBytes = await _decryptAesGcm(
        keyBytes,
        respJson['nonce'].toString(),
        respJson['ciphertext'].toString(),
      );
      final remotePayload = SyncVaultPayload.fromJson(
        jsonDecode(utf8.decode(plainBytes)) as Map<String, dynamic>,
      );
      final merged = await vault.mergeSyncPayload(remotePayload);
      await vault.saveLinkedDevice(
        dev.copyWith(
          deviceName: respJson['deviceName']?.toString().isNotEmpty == true
              ? respJson['deviceName'].toString()
              : dev.deviceName,
          lastSyncedAt: DateTime.now().toUtc().toIso8601String(),
          lastVaultHash: respJson['vaultHash']?.toString(),
        ),
      );
      return WifiSyncResult(mergedCount: merged, peerHost: '${dev.lastIp}:${dev.port}');
    } finally {
      client.close(force: true);
    }
  }

  Future<WifiSyncResult> exchangeWithQrJson(String qrJson) async {
    final Map<String, dynamic> qr = jsonDecode(qrJson.trim()) as Map<String, dynamic>;
    final version = (qr['v'] as num?)?.toInt() ?? 0;
    if (version != 1) {
      throw Exception('Unsupported OpTerm Sync protocol version: $version');
    }

    final candidates = <String>[];
    final primary = qr['host']?.toString().trim() ?? '';
    if (primary.isNotEmpty) candidates.add(primary);
    final rawHosts = qr['hosts'] as List?;
    if (rawHosts != null) {
      for (final h in rawHosts) {
        final s = h.toString().trim();
        if (s.isNotEmpty && !candidates.contains(s)) candidates.add(s);
      }
    }

    final port = (qr['port'] as num?)?.toInt() ?? 0;
    final pin = qr['pin']?.toString() ?? '';
    final keyB64 = qr['key']?.toString() ?? '';
    if (candidates.isEmpty || port <= 0 || pin.isEmpty || keyB64.isEmpty) {
      throw Exception('Invalid QR Sync payload.');
    }

    final keyBytes = base64Decode(keyB64.trim());
    if (keyBytes.length != 32) {
      throw Exception('Invalid AES-256 sync key length.');
    }

    return _exchangeCandidates(candidates, port, pin, keyBytes, mode: 'qr');
  }

  Future<WifiSyncResult> exchangeWithPin(String endpoint, String pin) async {
    final cleanEndpoint = endpoint
        .trim()
        .replaceFirst(RegExp(r'^https?://'), '')
        .replaceAll('/', '');
    if (cleanEndpoint.isEmpty) {
      throw Exception('Desktop IP:Port is required.');
    }
    String host = cleanEndpoint;
    int port = defaultSyncPort;
    if (cleanEndpoint.contains(':')) {
      final parts = cleanEndpoint.split(':');
      host = parts.first.trim();
      port = int.tryParse(parts.last.trim()) ?? defaultSyncPort;
    }

    final cleanPin = pin.trim();
    if (cleanPin.length != 6) {
      throw Exception('PIN must be 6 digits.');
    }

    final client = HttpClient()..connectionTimeout = const Duration(seconds: 5);
    try {
      final req = await client.getUrl(Uri.parse('http://$host:$port/sync/status'));
      final resp = await req.close();
      final body = await utf8.decoder.bind(resp).join();
      if (resp.statusCode != 200) {
        throw Exception('Peer $host:$port status ${resp.statusCode}');
      }
      final json = jsonDecode(body) as Map<String, dynamic>;
      final saltB64 = json['salt']?.toString() ?? '';
      final salt = base64Decode(saltB64);
      final srvPubB64 = json['ecdhPub']?.toString().trim() ?? '';
      List<int> keyBytes;
      String? cliPubB64;
      String? usedSrvPubB64;
      if (srvPubB64.isNotEmpty) {
        final cliKp = await X25519().newKeyPair();
        final cliPub = await cliKp.extractPublicKey();
        cliPubB64 = base64Encode(cliPub.bytes);
        usedSrvPubB64 = srvPubB64;
        final shared = await X25519().sharedSecretKey(
          keyPair: cliKp,
          remotePublicKey: SimplePublicKey(base64Decode(srvPubB64), type: KeyPairType.x25519),
        );
        final sharedBytes = await shared.extractBytes();
        keyBytes = await _deriveEcdhPinKey(sharedBytes, cleanPin, salt);
      } else {
        keyBytes = await _derivePinKey(cleanPin, salt);
      }
      return await _exchangeCandidates(
        [host],
        port,
        cleanPin,
        keyBytes,
        mode: 'pin',
        ecdhPub: cliPubB64,
        serverEcdhPub: usedSrvPubB64,
      );
    } finally {
      client.close(force: true);
    }
  }

  Future<WifiSyncResult> _exchangeCandidates(
    List<String> candidates,
    int port,
    String pin,
    List<int> keyBytes, {
    required String mode,
    String? ecdhPub,
    String? serverEcdhPub,
  }) async {
    final localJsonBytes = utf8.encode(jsonEncode(vault.exportSyncPayload().toJson()));
    final encrypted = await _encryptAesGcm(keyBytes, localJsonBytes);
    final localHash = await vault.computeVaultHash();
    final listenPort = serverStatus.active ? serverStatus.port : defaultSyncPort;

    final reqBody = jsonEncode({
      'pin': pin,
      'mode': mode,
      'nonce': encrypted.$1,
      'ciphertext': encrypted.$2,
      'deviceId': vault.deviceIdentity.deviceId,
      'deviceName': vault.deviceIdentity.deviceName,
      'platform': vault.deviceIdentity.platform,
      'listenPort': listenPort,
      'vaultHash': localHash,
      if (ecdhPub != null) 'ecdhPub': ecdhPub,
      if (serverEcdhPub != null) 'serverEcdhPub': serverEcdhPub,
    });

    Object? lastError;
    for (final host in candidates) {
      final client = HttpClient()..connectionTimeout = const Duration(seconds: 4);
      try {
        final reqBytes = utf8.encode(reqBody);
        final request = await client.postUrl(Uri.parse('http://$host:$port/sync/exchange'));
        request.headers.contentType = ContentType.json;
        request.contentLength = reqBytes.length;
        request.add(reqBytes);

        final response = await request.close().timeout(const Duration(seconds: 10));
        final responseBody = await utf8.decoder.bind(response).join();

        if (response.statusCode != 200) {
          throw Exception('Sync peer rejected (${response.statusCode}): $responseBody');
        }

        final respJson = jsonDecode(responseBody) as Map<String, dynamic>;
        final plainBytes = await _decryptAesGcm(
          keyBytes,
          respJson['nonce'].toString(),
          respJson['ciphertext'].toString(),
        );

        final remotePayload = SyncVaultPayload.fromJson(
          jsonDecode(utf8.decode(plainBytes)) as Map<String, dynamic>,
        );
        final merged = await vault.mergeSyncPayload(remotePayload);

        final remoteId = respJson['deviceId']?.toString() ?? '';
        if (remoteId.isNotEmpty) {
          await vault.saveLinkedDevice(
            LinkedDeviceItem(
              deviceId: remoteId,
              deviceName: respJson['deviceName']?.toString().isNotEmpty == true
                  ? respJson['deviceName'].toString()
                  : 'OpTerm ($host)',
              platform: respJson['platform']?.toString() ?? 'desktop',
              lastIp: host,
              port: port,
              sharedKey: base64Encode(keyBytes),
              lastSyncedAt: DateTime.now().toUtc().toIso8601String(),
              lastVaultHash: respJson['vaultHash']?.toString(),
            ),
          );
        }

        return WifiSyncResult(mergedCount: merged, peerHost: '$host:$port');
      } catch (e) {
        lastError = e;
      } finally {
        client.close(force: true);
      }
    }

    throw Exception(
      'Unable to reach Desktop at ${candidates.join(', ')}:$port ($lastError). '
      'If both devices are on the same Wi-Fi, try using a Mobile Hotspot / private Wi-Fi '
      '(some routers enable Client Isolation), ensure Desktop Firewall allows TCP 42890, or use "Host on Mobile".',
    );
  }

  Future<(String, String)> _encryptAesGcm(List<int> keyBytes, List<int> plain) async {
    final algorithm = AesGcm.with256bits();
    final secretKey = SecretKey(keyBytes);
    final nonce = algorithm.newNonce();
    final box = await algorithm.encrypt(plain, secretKey: secretKey, nonce: nonce);
    return (
      base64Encode(nonce),
      base64Encode(<int>[...box.cipherText, ...box.mac.bytes]),
    );
  }

  Future<List<int>> _decryptAesGcm(List<int> keyBytes, String nonceB64, String ctB64) async {
    final algorithm = AesGcm.with256bits();
    final secretKey = SecretKey(keyBytes);
    final nonce = base64Decode(nonceB64.trim());
    final ct = base64Decode(ctB64.trim());
    if (ct.length < 16) throw Exception('Corrupted encrypted sync payload.');
    final cipherBytes = ct.sublist(0, ct.length - 16);
    final macBytes = ct.sublist(ct.length - 16);
    return algorithm.decrypt(
      SecretBox(cipherBytes, nonce: nonce, mac: Mac(macBytes)),
      secretKey: secretKey,
    );
  }

  @override
  void dispose() {
    stopServer();
    super.dispose();
  }
}
