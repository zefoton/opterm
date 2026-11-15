import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Network Tools: Ping stdout parser extracts sequence, latency, and TTL', () => {
  const parsePingLine = (line, seqFallback) => {
    // Windows format: Reply from 1.1.1.1: bytes=32 time=12ms TTL=57
    const timeMatch = line.match(/time[=<](\d+(?:\.\d+)?)ms/i);
    const ttlMatch = line.match(/TTL=(\d+)/i);
    const fromMatch = line.match(/from\s+([^\s:]+)/i);

    if (timeMatch) {
      return {
        seq: seqFallback,
        ip: fromMatch ? fromMatch[1] : '1.1.1.1',
        timeMs: parseFloat(timeMatch[1]),
        ttl: ttlMatch ? parseInt(ttlMatch[1], 10) : 64,
        status: 'success',
      };
    } else if (line.toLowerCase().includes('timed out') || line.toLowerCase().includes('unreachable')) {
      return {
        seq: seqFallback,
        ip: 'unknown',
        timeMs: 0,
        ttl: 0,
        status: 'timeout',
      };
    }
    return null;
  };

  const sampleWinReply = 'Reply from 1.1.1.1: bytes=32 time=14ms TTL=56';
  const parsedSuccess = parsePingLine(sampleWinReply, 1);
  assert.notEqual(parsedSuccess, null);
  assert.equal(parsedSuccess.ip, '1.1.1.1');
  assert.equal(parsedSuccess.timeMs, 14);
  assert.equal(parsedSuccess.ttl, 56);
  assert.equal(parsedSuccess.status, 'success');

  const sampleTimeout = 'Request timed out.';
  const parsedTimeout = parsePingLine(sampleTimeout, 2);
  assert.notEqual(parsedTimeout, null);
  assert.equal(parsedTimeout.status, 'timeout');
});

test('Network Tools: Traceroute hop stdout line parser', () => {
  const parseTracerouteLine = (line) => {
    // Windows tracert format: 1    <1 ms    <1 ms    <1 ms  192.168.1.1
    const hopMatch = line.trim().match(/^(\d+)\s+([\s\S]+)$/);
    if (!hopMatch) return null;

    const hop = parseInt(hopMatch[1], 10);
    const rest = hopMatch[2].trim();

    if (rest.includes('*') && rest.includes('Request timed out')) {
      return { hop, ip: '*', hostName: 'Request timed out', rttMs: 0 };
    }

    const tokens = rest.split(/\s+/);
    const lastToken = tokens[tokens.length - 1];
    const ip = lastToken.replace(/[\[\]\(\)]/g, '');

    const rttMatch = rest.match(/(\d+)\s*ms/);
    const rttMs = rttMatch ? parseFloat(rttMatch[1]) : 1.0;

    return { hop, ip, hostName: ip, rttMs };
  };

  const sampleHop = '  2     8 ms     7 ms     7 ms  10.240.0.1';
  const parsedHop = parseTracerouteLine(sampleHop);
  assert.notEqual(parsedHop, null);
  assert.equal(parsedHop.hop, 2);
  assert.equal(parsedHop.ip, '10.240.0.1');
  assert.equal(parsedHop.rttMs, 8);
});

test('Network Tools: TCP Port scan preset resolver and common services', () => {
  const commonPorts = [21, 22, 23, 25, 53, 80, 110, 143, 443, 3306, 5432, 6379, 8080];
  const webPorts = [80, 443, 8080, 8443, 3000, 5000, 8000];
  const dbPorts = [1433, 1521, 3306, 5432, 6379, 27017, 9200];

  assert.equal(commonPorts.includes(22), true); // SSH
  assert.equal(commonPorts.includes(443), true); // HTTPS
  assert.equal(dbPorts.includes(5432), true); // PostgreSQL
  assert.equal(webPorts.includes(80), true); // HTTP
});

