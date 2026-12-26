import 'dart:convert';
import 'package:dartssh2/dartssh2.dart';
import '../models/vault_models.dart';
import 'vault_storage_service.dart';

class HostKeyMismatchException implements Exception {
  final String hostname;
  final int port;
  final String keyType;
  final String expectedFingerprint;
  final String actualFingerprint;

  const HostKeyMismatchException({
    required this.hostname,
    required this.port,
    required this.keyType,
    required this.expectedFingerprint,
    required this.actualFingerprint,
  });

  @override
  String toString() =>
      'Host key mismatch for $hostname:$port ($keyType)\n'
      'Expected: $expectedFingerprint\n'
      'Actual: $actualFingerprint';
}

class SshSessionService {
  static Future<SSHClient> connect(
    HostConfig host,
    VaultStorageService vault, {
    void Function(String log)? onLog,
  }) async {
    final hostname = host.hostname.trim();
    if (hostname.isEmpty) {
      throw Exception('Hostname / IP cannot be empty.');
    }

    onLog?.call('Opening TCP socket to $hostname:${host.port}...');
    final socket = await SSHSocket.connect(
      hostname,
      host.port,
      timeout: const Duration(seconds: 12),
    );
    onLog?.call('TCP connected. Performing SSH handshake...');

    List<SSHKeyPair>? identities;
    if (host.privateKeyId != null && host.privateKeyId!.isNotEmpty) {
      final matched = vault.keys.where((k) => k.id == host.privateKeyId).toList();
      if (matched.isEmpty) {
        socket.destroy();
        throw Exception('Selected SSH key was not found in Keychain.');
      }
      final passphrase = (host.passphrase?.isNotEmpty == true)
          ? host.passphrase
          : (host.password?.isNotEmpty == true ? host.password : null);
      try {
        identities = SSHKeyPair.fromPem(matched.first.privateKey, passphrase);
        onLog?.call('Loaded SSH Key "${matched.first.name}" (${matched.first.keyType}).');
      } catch (e) {
        socket.destroy();
        throw Exception('Failed to unlock SSH key "${matched.first.name}": $e');
      }
    }

    HostKeyMismatchException? mismatchError;

    final client = SSHClient(
      socket,
      username: host.username.trim(),
      identities: identities,
      keepAliveInterval: Duration(seconds: vault.settings.keepAliveSeconds.clamp(5, 120)),
      onVerifyHostKey: (type, fingerprintBytes) async {
        final fp = utf8.decode(fingerprintBytes, allowMalformed: true);
        onLog?.call('Server host key ($type): $fp');

        if (!vault.settings.verifyHostKey) {
          return true;
        }

        // Match by hostname, port, AND keyType (servers have separate Ed25519/ECDSA/RSA keys)
        final normalizedType = type.toLowerCase();
        final sameHost = vault.knownHosts
            .where((k) => k.hostname == hostname && k.port == host.port)
            .toList();
        final sameType = sameHost
            .where((k) => k.keyType.toLowerCase() == normalizedType)
            .toList();

        if (sameType.isEmpty) {
          onLog?.call('Trust On First Use ($type): Saving host key to Known Hosts.');
          await vault.saveKnownHost(
            KnownHostItem(
              id: 'kh-${DateTime.now().millisecondsSinceEpoch}',
              hostname: hostname,
              port: host.port,
              keyType: type,
              fingerprint: fp,
              trusted: true,
              firstSeen: DateTime.now().toUtc().toIso8601String(),
            ),
          );
          return true;
        }

        final saved = sameType.first;
        if (saved.fingerprint != fp) {
          mismatchError = HostKeyMismatchException(
            hostname: hostname,
            port: host.port,
            keyType: type,
            expectedFingerprint: saved.fingerprint,
            actualFingerprint: fp,
          );
          onLog?.call('Host key mismatch for $type! Waiting for user confirmation.');
          return false;
        }

        onLog?.call('Host key verified against Known Hosts.');
        return true;
      },
      onPasswordRequest: () => host.password ?? '',
    );

    try {
      await client.authenticated;
      onLog?.call('SSH authentication succeeded as ${host.username}.');
      return client;
    } catch (e) {
      client.close();
      if (mismatchError != null) {
        throw mismatchError!;
      }
      rethrow;
    }
  }
}
