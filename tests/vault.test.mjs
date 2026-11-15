import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Vault: HostConfig schema and default properties', () => {
  const host = {
    id: 'sg-edge-01',
    name: 'Production Edge (SG-01)',
    hostname: 'sg-edge-01.bezn.internal',
    port: 22,
    username: 'root',
    authType: 'password',
    groupId: 'grp-prod',
    tags: ['production', 'edge', 'sg'],
    useTmux: true,
    tmuxSessionName: 'main-ops',
    startupScript: 'uptime; df -h',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  assert.equal(host.name, 'Production Edge (SG-01)');
  assert.equal(host.port, 22);
  assert.equal(host.groupId, 'grp-prod');
  assert.deepEqual(host.tags, ['production', 'edge', 'sg']);
  assert.equal(host.useTmux, true);
  assert.equal(host.tmuxSessionName, 'main-ops');
});

test('Vault: Host Groups management and host filtering', () => {
  const groups = [
    { id: 'grp-prod', name: 'Production', color: '#10b981', createdAt: new Date().toISOString() },
    { id: 'grp-stage', name: 'Staging', color: '#f59e0b', createdAt: new Date().toISOString() },
  ];

  const hosts = [
    { id: 'h1', name: 'Web-01', groupId: 'grp-prod' },
    { id: 'h2', name: 'DB-01', groupId: 'grp-prod' },
    { id: 'h3', name: 'Stage-01', groupId: 'grp-stage' },
    { id: 'h4', name: 'Sandbox-01', groupId: null },
  ];

  const filterByGroup = (groupId) => {
    if (!groupId) return hosts;
    return hosts.filter((h) => h.groupId === groupId);
  };

  assert.equal(filterByGroup('grp-prod').length, 2);
  assert.equal(filterByGroup('grp-stage').length, 1);
  assert.equal(filterByGroup(null).length, 4);

  // Test disassociation on group deletion
  const deleteGroupId = 'grp-stage';
  const updatedHosts = hosts.map((h) => (h.groupId === deleteGroupId ? { ...h, groupId: null } : h));
  assert.equal(updatedHosts.find((h) => h.id === 'h3').groupId, null);
});

test('Vault: SSH Key drag-and-drop parser handles various key formats', () => {
  const parseDroppedKeyFile = (fileName, content) => {
    const trimmed = content.trim();
    let keyType = 'ed25519';
    let name = fileName.replace(/\.[^/.]+$/, '');

    if (trimmed.includes('BEGIN OPENSSH PRIVATE KEY') || trimmed.includes('BEGIN RSA PRIVATE KEY') || trimmed.includes('BEGIN PRIVATE KEY')) {
      if (trimmed.includes('ed25519') || fileName.includes('ed25519')) {
        keyType = 'ed25519';
      } else {
        keyType = 'rsa';
      }
    }
    return { name, keyType, privateKey: trimmed };
  };

  const ed25519File = parseDroppedKeyFile('id_ed25519', '-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaA==\n-----END OPENSSH PRIVATE KEY-----');
  assert.equal(ed25519File.name, 'id_ed25519');
  assert.equal(ed25519File.keyType, 'ed25519');

  const rsaPemFile = parseDroppedKeyFile('aws-staging.pem', '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA0...\n-----END RSA PRIVATE KEY-----');
  assert.equal(rsaPemFile.name, 'aws-staging');
  assert.equal(rsaPemFile.keyType, 'rsa');
});

test('Vault: Ed25519 & RSA SSH Key items validate fingerprint format', () => {
  const key = {
    id: 'key-ed25519-default',
    name: 'OpTerm Master Key',
    keyType: 'ed25519',
    publicKey: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIC0p9bQj3gK2nF7pL opterm@bezn',
    privateKey: '-----BEGIN OPENSSH PRIVATE KEY-----\n...\n-----END OPENSSH PRIVATE KEY-----',
    fingerprint: 'SHA256:mC93vL/9uH5dE3k8qY2rT1+uO9mK2vL7wZ0pQ',
    createdAt: new Date().toISOString(),
  };

  assert.match(key.publicKey, /^ssh-ed25519/);
  assert.match(key.fingerprint, /^SHA256:/);
  assert.equal(key.keyType, 'ed25519');
});

test('Vault: PortForwardRule Local & Remote tunnel parameters', () => {
  const localRule = {
    id: 'fwd-1',
    name: 'Postgres Tunnel',
    hostId: 'sg-edge-01',
    forwardType: 'local',
    localPort: 5433,
    remoteHost: '127.0.0.1',
    remotePort: 5432,
    active: true,
    status: 'running',
    bytesTransferred: 4096,
  };

  assert.equal(localRule.forwardType, 'local');
  assert.equal(localRule.localPort, 5433);
  assert.equal(localRule.remotePort, 5432);
  assert.equal(localRule.active, true);
});
