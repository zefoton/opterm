import 'dart:async';
import 'dart:io';
import 'package:dartssh2/dartssh2.dart';
import 'package:flutter/foundation.dart';
import '../models/vault_models.dart';
import 'ssh_session_service.dart';
import 'vault_storage_service.dart';

class ActiveTunnelState {
  final PortForwardRule rule;
  SSHClient? client;
  ServerSocket? localServer;
  SSHRemoteForward? remoteForward;
  SSHDynamicForward? dynamicForward;
  String status; // "running" | "error"
  String? errorMessage;
  int bytesSent = 0;
  int bytesReceived = 0;

  ActiveTunnelState({
    required this.rule,
    this.status = 'running',
  });
}

class PortForwardService extends ChangeNotifier {
  final VaultStorageService vault;
  final Map<String, ActiveTunnelState> _active = {};
  DateTime _lastNotify = DateTime.fromMillisecondsSinceEpoch(0);

  PortForwardService(this.vault);

  bool isRunning(String ruleId) => _active[ruleId]?.status == 'running';
  ActiveTunnelState? getState(String ruleId) => _active[ruleId];

  Future<void> toggleRule(PortForwardRule rule) async {
    if (isRunning(rule.id)) {
      await stopRule(rule.id);
    } else {
      await startRule(rule);
    }
  }

  Future<void> startRule(PortForwardRule rule) async {
    await stopRule(rule.id);

    final matchedHosts = vault.hosts.where((h) => h.id == rule.hostId).toList();
    if (matchedHosts.isEmpty) {
      throw Exception('Target SSH host not found in Vault.');
    }
    final host = matchedHosts.first;

    final state = ActiveTunnelState(rule: rule, status: 'running');
    _active[rule.id] = state;
    notifyListeners();

    try {
      final client = await SshSessionService.connect(host, vault);
      state.client = client;

      if (rule.forwardType == 'local') {
        final server = await ServerSocket.bind(InternetAddress.loopbackIPv4, rule.localPort);
        state.localServer = server;

        server.listen((Socket localSocket) async {
          try {
            final channel = await client.forwardLocal(rule.remoteHost, rule.remotePort);
            _pipeSocketAndChannel(localSocket, channel, state);
          } catch (_) {
            localSocket.destroy();
          }
        }, onError: (Object err) {
          state.status = 'error';
          state.errorMessage = err.toString();
          notifyListeners();
        });
      } else if (rule.forwardType == 'remote') {
        final remoteFwd = await client.forwardRemote(
          host: '127.0.0.1',
          port: rule.remotePort,
        );
        if (remoteFwd == null) {
          throw Exception('Remote server refused tcpip-forward on port ${rule.remotePort}.');
        }
        state.remoteForward = remoteFwd;

        remoteFwd.connections.listen((SSHForwardChannel channel) async {
          try {
            final localSocket = await Socket.connect(
              InternetAddress.loopbackIPv4,
              rule.localPort,
              timeout: const Duration(seconds: 6),
            );
            _pipeSocketAndChannel(localSocket, channel, state);
          } catch (_) {
            channel.close();
          }
        });
      } else if (rule.forwardType == 'dynamic') {
        final dyn = await client.forwardDynamic(
          bindHost: '127.0.0.1',
          bindPort: rule.localPort,
        );
        state.dynamicForward = dyn;
      }

      unawaited(client.done.then((_) {
        if (_active[rule.id] == state) {
          stopRule(rule.id);
        }
      }));

      notifyListeners();
    } catch (e) {
      await stopRule(rule.id);
      rethrow;
    }
  }

  void _notifyThrottled() {
    final now = DateTime.now();
    if (now.difference(_lastNotify).inMilliseconds >= 300) {
      _lastNotify = now;
      notifyListeners();
    }
  }

  void _pipeSocketAndChannel(
    Socket socket,
    SSHForwardChannel channel,
    ActiveTunnelState state,
  ) {
    socket.listen(
      (Uint8List data) {
        state.bytesSent += data.length;
        channel.sink.add(data);
        _notifyThrottled();
      },
      onDone: () => channel.close(),
      onError: (_) => channel.destroy(),
    );

    channel.stream.listen(
      (Uint8List data) {
        state.bytesReceived += data.length;
        socket.add(data);
        _notifyThrottled();
      },
      onDone: () => socket.close(),
      onError: (_) => socket.destroy(),
    );
  }

  Future<void> stopRule(String ruleId) async {
    final existing = _active.remove(ruleId);
    if (existing != null) {
      try {
        await existing.localServer?.close();
      } catch (_) {}
      try {
        existing.remoteForward?.close();
      } catch (_) {}
      try {
        await existing.dynamicForward?.close();
      } catch (_) {}
      try {
        existing.client?.close();
      } catch (_) {}
      notifyListeners();
    }
  }

  Future<void> stopAll() async {
    final ids = _active.keys.toList();
    for (final id in ids) {
      await stopRule(id);
    }
  }

  @override
  void dispose() {
    stopAll();
    super.dispose();
  }
}
