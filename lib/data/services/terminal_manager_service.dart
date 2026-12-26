import 'dart:async';
import 'dart:convert';
import 'package:dartssh2/dartssh2.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:xterm/xterm.dart';
import '../models/vault_models.dart';
import 'ssh_session_service.dart';
import 'vault_storage_service.dart';

enum TerminalConnStatus { connecting, connected, error, disconnected }

class TerminalSessionState {
  final String id;
  HostConfig host;
  final Terminal terminal;
  final TerminalController controller;
  SSHClient? client;
  SSHSession? session;
  TerminalConnStatus status;
  String? errorMessage;
  HostKeyMismatchException? hostKeyMismatch;
  final List<String> logs = [];

  bool ctrlSticky = false;
  bool altSticky = false;
  int connectStep = 1; // 1 = Socket, 2 = Fingerprint, 3 = Shell

  TerminalSessionState({
    required this.id,
    required this.host,
    this.status = TerminalConnStatus.connecting,
  })  : terminal = Terminal(maxLines: 2000),
        controller = TerminalController();

  void addLog(String msg) {
    final now = DateTime.now().toIso8601String().substring(11, 19);
    logs.add('[$now] $msg');
    if (logs.length > 60) logs.removeAt(0);
  }
}

class TerminalManagerService extends ChangeNotifier {
  static const _savedSessionsKey = 'opterm_mobile_saved_sessions_v1';
  static const _savedActiveHostKey = 'opterm_mobile_saved_active_host_v1';
  static const MethodChannel _fgChannel =
      MethodChannel('com.zefoton.opterm.mobile/foreground_session');

  final VaultStorageService vault;
  final List<TerminalSessionState> sessions = [];
  String? activeSessionId;
  bool viewListMode = true;

  TerminalManagerService(this.vault);

  Future<void> _syncForegroundService() async {
    if (vault.inMemory) return;
    final activeCount = sessions
        .where((s) =>
            s.status == TerminalConnStatus.connected ||
            s.status == TerminalConnStatus.connecting)
        .length;
    try {
      await _fgChannel.invokeMethod('updateSessions', {'count': activeCount});
    } catch (_) {}
  }

  Future<void> _persistOpenSessions() async {
    if (vault.inMemory) return;
    try {
      final prefs = await SharedPreferences.getInstance();
      final hostIds = sessions.map((s) => s.host.id).where((id) => id.isNotEmpty).toList();
      await prefs.setStringList(_savedSessionsKey, hostIds);
      final activeHostId = activeSession?.host.id ?? '';
      await prefs.setString(_savedActiveHostKey, activeHostId);
    } catch (_) {}
  }

  Future<void> restoreSavedSessions() async {
    if (vault.inMemory || sessions.isNotEmpty) return;
    try {
      final prefs = await SharedPreferences.getInstance();
      final hostIds = prefs.getStringList(_savedSessionsKey) ?? const [];
      if (hostIds.isEmpty) return;
      final activeHostId = prefs.getString(_savedActiveHostKey);

      for (final hid in hostIds) {
        final matched = vault.hosts.where((h) => h.id == hid).toList();
        if (matched.isEmpty) continue;
        final id = 'term-${DateTime.now().microsecondsSinceEpoch}-${sessions.length}';
        final state = TerminalSessionState(id: id, host: matched.first);
        sessions.add(state);
        if (matched.first.id == activeHostId) {
          activeSessionId = id;
        }
        unawaited(_connectSession(state));
      }
      if (sessions.isNotEmpty) {
        activeSessionId ??= sessions.first.id;
        viewListMode = true;
        notifyListeners();
      }
    } catch (_) {}
  }

  TerminalSessionState? get activeSession {
    if (sessions.isEmpty) return null;
    if (activeSessionId == null) return sessions.first;
    final found = sessions.where((s) => s.id == activeSessionId).toList();
    return found.isNotEmpty ? found.first : sessions.first;
  }

  void selectSession(String id) {
    activeSessionId = id;
    viewListMode = false;
    notifyListeners();
    unawaited(_persistOpenSessions());
    unawaited(_syncForegroundService());
  }

  void showSessionsList() {
    viewListMode = true;
    notifyListeners();
  }

  Future<TerminalSessionState> openSession(HostConfig host) async {
    final id = 'term-${DateTime.now().microsecondsSinceEpoch}';
    final state = TerminalSessionState(id: id, host: host);
    sessions.add(state);
    activeSessionId = id;
    viewListMode = false;
    notifyListeners();
    unawaited(_persistOpenSessions());
    await _connectSession(state);
    return state;
  }

  Future<void> reconnectSession(String sessionId, {HostConfig? updatedHost}) async {
    final idx = sessions.indexWhere((s) => s.id == sessionId);
    if (idx < 0) return;
    final state = sessions[idx];
    if (updatedHost != null) {
      state.host = updatedHost;
    }
    _disposeSocket(state);
    state.status = TerminalConnStatus.connecting;
    state.errorMessage = null;
    state.hostKeyMismatch = null;
    notifyListeners();
    await _connectSession(state);
  }

  Future<void> trustMismatchedKeyAndReconnect(String sessionId) async {
    final idx = sessions.indexWhere((s) => s.id == sessionId);
    if (idx < 0) return;
    final state = sessions[idx];
    final mismatch = state.hostKeyMismatch;
    if (mismatch != null) {
      await vault.saveKnownHost(
        KnownHostItem(
          id: 'kh-${DateTime.now().millisecondsSinceEpoch}',
          hostname: mismatch.hostname,
          port: mismatch.port,
          keyType: mismatch.keyType,
          fingerprint: mismatch.actualFingerprint,
          trusted: true,
          firstSeen: DateTime.now().toUtc().toIso8601String(),
        ),
      );
    }
    await reconnectSession(sessionId);
  }

  Future<void> _connectSession(TerminalSessionState state) async {
    final host = state.host;
    state.connectStep = 1;
    state.addLog('Connecting to ${host.username}@${host.hostname}:${host.port}...');
    state.terminal.write('\r\n\x1b[36m[OpTerm] Connecting to ${host.username}@${host.hostname}:${host.port}...\x1b[0m\r\n');

    try {
      final client = await SshSessionService.connect(
        host,
        vault,
        onLog: (line) {
          if (line.contains('handshake') || line.contains('host key')) {
            state.connectStep = 2;
          } else if (line.contains('authentication succeeded')) {
            state.connectStep = 3;
          }
          state.addLog(line);
          notifyListeners();
        },
      );

      final session = await client.shell(
        pty: SSHPtyConfig(
          type: 'xterm-256color',
          width: state.terminal.viewWidth > 0 ? state.terminal.viewWidth : 80,
          height: state.terminal.viewHeight > 0 ? state.terminal.viewHeight : 24,
        ),
      );

      state.client = client;
      state.session = session;
      state.status = TerminalConnStatus.connected;
      state.connectStep = 3;
      state.errorMessage = null;
      state.hostKeyMismatch = null;
      state.addLog('Interactive PTY shell opened.');
      unawaited(_syncForegroundService());

      state.terminal.onOutput = (data) {
        String out = data;
        if (state.ctrlSticky && out.isNotEmpty) {
          final code = out.toUpperCase().codeUnitAt(0);
          if (code >= 64 && code <= 95) {
            out = String.fromCharCode(code - 64) + out.substring(1);
          }
          state.ctrlSticky = false;
          notifyListeners();
        } else if (state.altSticky && out.isNotEmpty) {
          out = '\x1b$out';
          state.altSticky = false;
          notifyListeners();
        }
        session.write(Uint8List.fromList(utf8.encode(out)));
      };
      state.terminal.onResize = (w, h, pw, ph) {
        session.resizeTerminal(w, h, pw, ph);
      };

      session.stdout.listen(
        (data) => state.terminal.write(utf8.decode(data, allowMalformed: true)),
        onDone: () {
          if (sessions.contains(state) && state.status == TerminalConnStatus.connected) {
            state.status = TerminalConnStatus.disconnected;
            state.errorMessage = 'Remote SSH session closed.';
            state.addLog('Remote SSH session closed.');
            state.terminal.write('\r\n\x1b[33m[OpTerm] Session disconnected.\x1b[0m\r\n');
            notifyListeners();
            unawaited(_syncForegroundService());
          }
        },
      );
      session.stderr.listen(
        (data) => state.terminal.write(utf8.decode(data, allowMalformed: true)),
      );

      if (host.startupScript != null && host.startupScript!.trim().isNotEmpty) {
        Future.delayed(const Duration(milliseconds: 500), () {
          if (state.status == TerminalConnStatus.connected) {
            session.write(Uint8List.fromList(utf8.encode('${host.startupScript!.trim()}\n')));
          }
        });
      }

      notifyListeners();
    } catch (e) {
      state.status = TerminalConnStatus.error;
      state.hostKeyMismatch = e is HostKeyMismatchException ? e : null;
      state.errorMessage = e.toString();
      state.addLog('ERROR: $e');
      state.terminal.write('\r\n\x1b[31m[Connection Failed] $e\x1b[0m\r\n');
      notifyListeners();
    }
  }

  void pingActiveSessions() {
    for (final s in sessions) {
      if (s.status == TerminalConnStatus.connected && s.client != null) {
        try {
          s.client!.ping();
        } catch (_) {}
      }
    }
  }

  void sendInput(String sessionId, String text) {
    final idx = sessions.indexWhere((s) => s.id == sessionId);
    if (idx < 0) return;
    sessions[idx].session?.write(Uint8List.fromList(utf8.encode(text)));
  }

  void sendToActive(String text) {
    final active = activeSession;
    if (active == null) return;
    active.session?.write(Uint8List.fromList(utf8.encode(text)));
  }

  void closeSession(String sessionId) {
    final idx = sessions.indexWhere((s) => s.id == sessionId);
    if (idx < 0) return;
    final state = sessions.removeAt(idx);
    _disposeSocket(state);
    state.controller.dispose();
    if (activeSessionId == sessionId) {
      activeSessionId = sessions.isNotEmpty ? sessions.last.id : null;
    }
    if (sessions.isEmpty) {
      viewListMode = true;
    }
    notifyListeners();
    unawaited(_persistOpenSessions());
    unawaited(_syncForegroundService());
  }

  void _disposeSocket(TerminalSessionState state) {
    try {
      state.session?.close();
    } catch (_) {}
    try {
      state.client?.close();
    } catch (_) {}
    state.session = null;
    state.client = null;
  }

  @override
  void dispose() {
    for (final s in sessions) {
      _disposeSocket(s);
      s.controller.dispose();
    }
    sessions.clear();
    super.dispose();
  }
}
