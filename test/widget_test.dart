import 'package:flutter_test/flutter_test.dart';
import 'package:opterm_mobile/data/models/vault_models.dart';
import 'package:opterm_mobile/data/services/ssh_keygen_service.dart';
import 'package:opterm_mobile/data/services/vault_storage_service.dart';

void main() {
  test('SyncVaultPayload JSON roundtrip and Smart Merge', () async {
    final vault = VaultStorageService(inMemory: true);
    final remote = SyncVaultPayload.fromJson({
      'hosts': [
        {
          'id': 'h1',
          'name': 'Prod Server',
          'hostname': '10.0.0.5',
          'port': 22,
          'username': 'ubuntu',
          'authType': 'password',
          'createdAt': '2026-12-25T00:00:00Z',
          'updatedAt': '2026-12-25T00:00:00Z',
        }
      ],
      'groups': [],
      'keys': [],
      'snippets': [],
      'knownHosts': [],
      'forwards': [
        {
          'id': 'f1',
          'name': 'DB Tunnel',
          'hostId': 'h1',
          'forwardType': 'local',
          'localPort': 5432,
          'remoteHost': '127.0.0.1',
          'remotePort': 5432,
        }
      ],
    });

    final merged = await vault.mergeSyncPayload(remote);
    expect(merged, 2);
    expect(vault.hosts.length, 1);
    expect(vault.forwards.length, 1);
    expect(vault.hosts.first.hostname, '10.0.0.5');
    expect(vault.forwards.first.localPort, 5432);
  });

  test('Ed25519 Keygen and PEM Import roundtrip', () async {
    final generated = await SshKeygenService.generateEd25519('test-key');
    expect(generated.keyType, 'ed25519');
    expect(generated.fingerprint.startsWith('SHA256:'), isTrue);
    expect(generated.publicKey.startsWith('ssh-ed25519 '), isTrue);

    final reimported = await SshKeygenService.importFromPem(
      name: 'test-key-reimport',
      privateKeyPem: generated.privateKey,
    );
    expect(reimported.fingerprint, generated.fingerprint);
  });
}
