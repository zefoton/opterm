import 'dart:convert';
import 'dart:typed_data';
import 'package:cryptography/cryptography.dart';
import 'package:dartssh2/dartssh2.dart';
import '../models/vault_models.dart';

class SshKeygenService {
  static final _sha256 = Sha256();

  static Future<String> computeFingerprint(Uint8List publicKeyWireBytes) async {
    final digest = await _sha256.hash(publicKeyWireBytes);
    final b64 = base64Encode(digest.bytes).replaceAll('=', '');
    return 'SHA256:$b64';
  }

  static Future<SshKeyItem> generateEd25519(String name) async {
    final cleanName = name.trim().isEmpty ? 'opterm-mobile-key' : name.trim();
    final algo = Ed25519();
    final kp = await algo.newKeyPair();
    final seed = await kp.extractPrivateKeyBytes();
    final pub = await kp.extractPublicKey();

    final pubBytes = Uint8List.fromList(pub.bytes);
    final priv64 = Uint8List.fromList([...seed, ...pubBytes]);
    final comment = '$cleanName@opterm-mobile';

    final sshPair = OpenSSHEd25519KeyPair(pubBytes, priv64, comment);
    final pem = sshPair.toPem();
    final wireBytes = sshPair.toPublicKey().encode();
    final publicKeyLine = 'ssh-ed25519 ${base64Encode(wireBytes)} $comment';
    final fingerprint = await computeFingerprint(wireBytes);

    return SshKeyItem(
      id: 'key-${DateTime.now().millisecondsSinceEpoch}',
      name: cleanName,
      keyType: 'ed25519',
      publicKey: publicKeyLine,
      privateKey: pem,
      fingerprint: fingerprint,
      createdAt: DateTime.now().toUtc().toIso8601String(),
    );
  }

  static Future<SshKeyItem> importFromPem({
    required String name,
    required String privateKeyPem,
    String? passphrase,
    String? publicKeyOverride,
    String? existingId,
    String? createdAt,
  }) async {
    final cleanName = name.trim();
    if (cleanName.isEmpty) {
      throw Exception('Key name is required.');
    }
    final cleanPem = privateKeyPem.replaceAll('\r\n', '\n').trim();
    if (cleanPem.isEmpty) {
      throw Exception('Private key PEM is required.');
    }

    final pairs = SSHKeyPair.fromPem(
      cleanPem,
      (passphrase?.isNotEmpty == true) ? passphrase : null,
    );
    if (pairs.isEmpty) {
      throw Exception('No valid SSH key pair found in PEM.');
    }

    final first = pairs.first;
    final wireBytes = first.toPublicKey().encode();
    final fingerprint = await computeFingerprint(wireBytes);
    final keyType = first.name.contains('rsa') ? 'rsa' : 'ed25519';
    final derivedPub = '${first.name} ${base64Encode(wireBytes)} $cleanName@opterm';
    final pubKey = (publicKeyOverride != null && publicKeyOverride.trim().isNotEmpty)
        ? publicKeyOverride.trim()
        : derivedPub;

    return SshKeyItem(
      id: existingId ?? 'key-${DateTime.now().millisecondsSinceEpoch}',
      name: cleanName,
      keyType: keyType,
      publicKey: pubKey,
      privateKey: '$cleanPem\n',
      fingerprint: fingerprint,
      createdAt: createdAt ?? DateTime.now().toUtc().toIso8601String(),
    );
  }
}
