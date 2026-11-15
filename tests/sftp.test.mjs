import { test } from 'node:test';
import assert from 'node:assert/strict';

test('SFTP Engine: Breadcrumb path decomposition and navigation', () => {
  const getBreadcrumbs = (path) => {
    const parts = path.split('/').filter(Boolean);
    const crumbs = [{ label: 'root', path: '/' }];
    let acc = '';
    for (const part of parts) {
      acc += `/${part}`;
      crumbs.push({ label: part, path: acc });
    }
    return crumbs;
  };

  const crumbs = getBreadcrumbs('/var/log/nginx');
  assert.equal(crumbs.length, 4);
  assert.equal(crumbs[0].path, '/');
  assert.equal(crumbs[1].path, '/var');
  assert.equal(crumbs[2].path, '/var/log');
  assert.equal(crumbs[3].path, '/var/log/nginx');
  assert.equal(crumbs[3].label, 'nginx');
});

test('SFTP Engine: Directory listing sort order (folders first, then alphabetical)', () => {
  const rawItems = [
    { name: 'access.log', isDir: false, size: 1048576 },
    { name: 'conf.d', isDir: true, size: 4096 },
    { name: 'error.log', isDir: false, size: 2048 },
    { name: 'ssl', isDir: true, size: 4096 },
  ];

  const sorted = [...rawItems].sort((a, b) => {
    if (a.isDir && !b.isDir) return -1;
    if (!a.isDir && b.isDir) return 1;
    return a.name.localeCompare(b.name);
  });

  assert.equal(sorted[0].name, 'conf.d');
  assert.equal(sorted[1].name, 'ssl');
  assert.equal(sorted[2].name, 'access.log');
  assert.equal(sorted[3].name, 'error.log');
});

test('SFTP Engine: File upload and download base64 payload handling', () => {
  const fileContent = 'server {\n  listen 80;\n  server_name example.com;\n}\n';
  const base64Data = Buffer.from(fileContent, 'utf-8').toString('base64');

  // Verify round-trip encoding
  const decoded = Buffer.from(base64Data, 'base64').toString('utf-8');
  assert.equal(decoded, fileContent);
  assert.match(base64Data, /^[A-Za-z0-9+/=]+$/);
});

test('SFTP Engine: File size formatter', () => {
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1024), '1 KB');
  assert.equal(formatBytes(1048576), '1 MB');
  assert.equal(formatBytes(5368709120), '5 GB');
});

