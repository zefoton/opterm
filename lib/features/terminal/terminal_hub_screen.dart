import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:xterm/xterm.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/terminal_themes.dart';
import '../../core/widgets/os_distro_icon.dart';
import '../../data/models/vault_models.dart';
import '../../data/services/ssh_session_service.dart';
import '../../data/services/terminal_manager_service.dart';
import '../../data/services/vault_storage_service.dart';
import '../hosts/host_editor_sheet.dart';

class TerminalHubScreen extends StatefulWidget {
  final VaultStorageService vault;
  final TerminalManagerService terminalManager;

  const TerminalHubScreen({
    super.key,
    required this.vault,
    required this.terminalManager,
  });

  @override
  State<TerminalHubScreen> createState() => _TerminalHubScreenState();
}

class _TerminalHubScreenState extends State<TerminalHubScreen> {
  bool _showConnLogs = false;
  final Map<String, GlobalKey<TerminalViewState>> _viewKeys = {};
  final GlobalKey _stackKey = GlobalKey();

  void _showHostPicker(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 18, 16, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Select Host to Connect', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                TextButton.icon(
                  onPressed: () async {
                    Navigator.pop(ctx);
                    final created = await showHostEditorSheet(context, widget.vault);
                    if (created != null) {
                      widget.terminalManager.openSession(created);
                    }
                  },
                  icon: const Icon(Icons.add, size: 18, color: AppTheme.emerald),
                  label: const Text('New Host', style: TextStyle(color: AppTheme.emerald)),
                ),
              ],
            ),
            const SizedBox(height: 8),
            if (widget.vault.hosts.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 20),
                child: Text(
                  'No hosts saved yet. Tap "New Host" above or sync from Desktop.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: AppTheme.textMuted),
                ),
              )
            else
              Flexible(
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: widget.vault.hosts.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (_, i) {
                    final h = widget.vault.hosts[i];
                    return ListTile(
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                        side: const BorderSide(color: AppTheme.borderSubtle),
                      ),
                      leading: OsDistroIcon(distro: h.osDistro, size: 26),
                      title: Text(h.name, style: const TextStyle(fontWeight: FontWeight.bold)),
                      subtitle: Text(
                        '${h.username}@${h.hostname}:${h.port}',
                        style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
                      ),
                      trailing: const Icon(Icons.play_arrow, color: AppTheme.emerald),
                      onTap: () {
                        Navigator.pop(ctx);
                        widget.terminalManager.openSession(h);
                      },
                    );
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }

  void _showSnippetPicker(TerminalSessionState session) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('Run Command Snippet', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 10),
            if (widget.vault.snippets.isEmpty)
              const Padding(
                padding: EdgeInsets.all(16),
                child: Text('No snippets saved yet.', style: TextStyle(color: AppTheme.textMuted)),
              )
            else
              Flexible(
                child: ListView.builder(
                  shrinkWrap: true,
                  itemCount: widget.vault.snippets.length,
                  itemBuilder: (_, i) {
                    final s = widget.vault.snippets[i];
                    return ListTile(
                      title: Text(s.title, style: const TextStyle(fontWeight: FontWeight.bold)),
                      subtitle: Text(
                        s.command,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontFamily: 'monospace', fontSize: 12, color: AppTheme.emerald),
                      ),
                      trailing: const Icon(Icons.send, size: 18, color: AppTheme.emerald),
                      onTap: () {
                        Navigator.pop(ctx);
                        widget.terminalManager.sendInput(session.id, '${s.command}\n');
                      },
                    );
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }

  Color _statusColor(TerminalConnStatus st) {
    switch (st) {
      case TerminalConnStatus.connected:
        return AppTheme.emerald;
      case TerminalConnStatus.connecting:
        return Colors.amber;
      case TerminalConnStatus.error:
      case TerminalConnStatus.disconnected:
        return Colors.redAccent;
    }
  }

  String _statusLabel(TerminalConnStatus st) {
    switch (st) {
      case TerminalConnStatus.connected:
        return 'Connected';
      case TerminalConnStatus.connecting:
        return 'Connecting';
      case TerminalConnStatus.error:
        return 'Failed';
      case TerminalConnStatus.disconnected:
        return 'Disconnected';
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Listenable.merge([widget.terminalManager, widget.vault]),
      builder: (context, _) {
        final sessions = widget.terminalManager.sessions;

        if (sessions.isEmpty) {
          return Scaffold(
            appBar: AppBar(
              title: const Text('Active Terminals', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
            ),
            body: Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.terminal, size: 54, color: AppTheme.textMuted),
                    const SizedBox(height: 14),
                    const Text(
                      'No Active SSH Terminals',
                      style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Choose one of your saved hosts to launch an interactive SSH terminal session.',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: AppTheme.textMuted, fontSize: 13),
                    ),
                    const SizedBox(height: 20),
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.emerald,
                        foregroundColor: const Color(0xFF022C22),
                        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 13),
                      ),
                      onPressed: () => _showHostPicker(context),
                      icon: const Icon(Icons.dns_outlined),
                      label: const Text('Select Host to Connect', style: TextStyle(fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              ),
            ),
          );
        }

        if (widget.terminalManager.viewListMode) {
          return Scaffold(
            appBar: AppBar(
              title: const Text('Active Terminals', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
              actions: [
                IconButton(
                  icon: const Icon(Icons.add_circle_outline, color: AppTheme.emerald),
                  tooltip: 'New Terminal Session',
                  onPressed: () => _showHostPicker(context),
                ),
              ],
            ),
            body: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: sessions.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (ctx, i) {
                final s = sessions[i];
                final color = _statusColor(s.status);
                return Card(
                  child: ListTile(
                    leading: OsDistroIcon(distro: s.host.osDistro, size: 26),
                    title: Row(
                      children: [
                        Icon(Icons.circle, size: 9, color: color),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(s.host.name, style: const TextStyle(fontWeight: FontWeight.bold)),
                        ),
                      ],
                    ),
                    subtitle: Text(
                      '${s.host.username}@${s.host.hostname}:${s.host.port} • ${_statusLabel(s.status)}',
                      style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
                    ),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          icon: const Icon(Icons.open_in_full, size: 18, color: AppTheme.emerald),
                          onPressed: () => widget.terminalManager.selectSession(s.id),
                        ),
                        IconButton(
                          icon: const Icon(Icons.close, size: 18, color: Colors.redAccent),
                          onPressed: () => widget.terminalManager.closeSession(s.id),
                        ),
                      ],
                    ),
                    onTap: () => widget.terminalManager.selectSession(s.id),
                  ),
                );
              },
            ),
          );
        }

        final active = widget.terminalManager.activeSession!;
        final themeOpt = optermTerminalThemes[widget.vault.settings.terminalThemeId] ??
            optermTerminalThemes['emerald']!;

        return Scaffold(
          appBar: AppBar(
            leading: IconButton(
              icon: const Icon(Icons.list_alt),
              tooltip: 'Active Terminals List',
              onPressed: () => widget.terminalManager.showSessionsList(),
            ),
            title: Row(
              children: [
                OsDistroIcon(distro: active.host.osDistro, size: 20),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        active.host.name,
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                        overflow: TextOverflow.ellipsis,
                      ),
                      Text(
                        '${active.host.username}@${active.host.hostname} • ${_statusLabel(active.status)}',
                        style: TextStyle(fontSize: 11, color: _statusColor(active.status)),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            actions: [
              IconButton(
                icon: const Icon(Icons.content_paste, size: 19),
                tooltip: 'Paste',
                onPressed: () async {
                  final data = await Clipboard.getData(Clipboard.kTextPlain);
                  if (data?.text != null && data!.text!.isNotEmpty) {
                    widget.terminalManager.sendInput(active.id, data.text!);
                  }
                },
              ),
              IconButton(
                icon: const Icon(Icons.code, size: 19),
                tooltip: 'Snippets',
                onPressed: () => _showSnippetPicker(active),
              ),
              PopupMenuButton<String>(
                icon: const Icon(Icons.more_vert, size: 20),
                onSelected: (value) async {
                  if (value == 'reconnect') {
                    widget.terminalManager.reconnectSession(active.id);
                  } else if (value == 'zoom_out') {
                    final next = (widget.vault.settings.fontSize - 1).clamp(9.0, 24.0);
                    widget.vault.updateSettings(widget.vault.settings.copyWith(fontSize: next));
                  } else if (value == 'zoom_in') {
                    final next = (widget.vault.settings.fontSize + 1).clamp(9.0, 24.0);
                    widget.vault.updateSettings(widget.vault.settings.copyWith(fontSize: next));
                  } else if (value == 'close') {
                    widget.terminalManager.closeSession(active.id);
                  }
                },
                itemBuilder: (_) => const [
                  PopupMenuItem(value: 'reconnect', child: Text('Reconnect')),
                  PopupMenuItem(value: 'zoom_in', child: Text('Larger Font')),
                  PopupMenuItem(value: 'zoom_out', child: Text('Smaller Font')),
                  PopupMenuItem(value: 'close', child: Text('Close Tab')),
                ],
              ),
            ],
          ),
          body: Column(
            children: [
              Expanded(
                child: Stack(
                  key: _stackKey,
                  children: [
                    TerminalView(
                      active.terminal,
                      key: _viewKeys.putIfAbsent(active.id, () => GlobalKey<TerminalViewState>()),
                      controller: active.controller,
                      theme: themeOpt.theme,
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                      keyboardType: TextInputType.visiblePassword,
                      deleteDetection: true,
                      textStyle: TerminalStyle(
                        fontSize: widget.vault.settings.fontSize,
                        fontFamily: 'monospace',
                      ),
                      autofocus: true,
                    ),
                    // Draggable Start & End Selection Pointers
                    AnimatedBuilder(
                      animation: active.controller,
                      builder: (ctx, _) {
                        final sel = active.controller.selection;
                        if (sel == null) return const SizedBox.shrink();
                        final viewState = _viewKeys[active.id]?.currentState;
                        final stackBox = _stackKey.currentContext?.findRenderObject() as RenderBox?;
                        if (viewState == null || stackBox == null) return const SizedBox.shrink();
                        try {
                          final rt = viewState.renderTerminal;
                          final lineH = rt.lineHeight;
                          final startLocal = rt.localToGlobal(rt.getOffset(sel.begin), ancestor: stackBox);
                          final endLocal = rt.localToGlobal(rt.getOffset(sel.end), ancestor: stackBox);
                          final maxW = stackBox.size.width;
                          final maxH = stackBox.size.height;

                          Widget buildHandle({
                            required Offset anchor,
                            required bool isStart,
                          }) {
                            final left = (anchor.dx - 13).clamp(0.0, (maxW - 26).clamp(0.0, maxW));
                            final top = (anchor.dy + lineH - 2).clamp(0.0, (maxH - 28).clamp(0.0, maxH));
                            return Positioned(
                              left: left,
                              top: top,
                              child: GestureDetector(
                                behavior: HitTestBehavior.opaque,
                                onPanUpdate: (details) {
                                  final cell = rt.getCellOffset(rt.globalToLocal(details.globalPosition));
                                  final baseOffset = isStart ? cell : sel.begin;
                                  final extentOffset = isStart ? sel.end : cell;
                                  active.controller.setSelection(
                                    active.terminal.buffer.createAnchorFromOffset(baseOffset),
                                    active.terminal.buffer.createAnchorFromOffset(extentOffset),
                                  );
                                },
                                child: Container(
                                  width: 26,
                                  height: 26,
                                  alignment: Alignment.topCenter,
                                  child: Container(
                                    width: 16,
                                    height: 16,
                                    decoration: BoxDecoration(
                                      color: AppTheme.emerald,
                                      shape: BoxShape.circle,
                                      border: Border.all(color: Colors.white, width: 2),
                                      boxShadow: const [BoxShadow(color: Colors.black54, blurRadius: 4)],
                                    ),
                                  ),
                                ),
                              ),
                            );
                          }

                          return Stack(
                            children: [
                              buildHandle(anchor: startLocal, isStart: true),
                              buildHandle(anchor: endLocal, isStart: false),
                            ],
                          );
                        } catch (_) {
                          return const SizedBox.shrink();
                        }
                      },
                    ),
                    if (active.status == TerminalConnStatus.connecting)
                      _ConnectingStepperOverlay(
                        session: active,
                        showLogs: _showConnLogs,
                        onToggleLogs: () => setState(() => _showConnLogs = !_showConnLogs),
                        onCancel: () => widget.terminalManager.closeSession(active.id),
                      )
                    else if ((active.status == TerminalConnStatus.error ||
                            active.status == TerminalConnStatus.disconnected) &&
                        active.hostKeyMismatch != null)
                      _FingerprintChangedOverlay(
                        session: active,
                        mismatch: active.hostKeyMismatch!,
                        showLogs: _showConnLogs,
                        onToggleLogs: () => setState(() => _showConnLogs = !_showConnLogs),
                        onRenewKey: () => widget.terminalManager.trustMismatchedKeyAndReconnect(active.id),
                        onCancel: () => widget.terminalManager.closeSession(active.id),
                      )
                    else if (active.status == TerminalConnStatus.error ||
                        active.status == TerminalConnStatus.disconnected)
                      _ConnectionErrorRecoveryOverlay(
                        key: ValueKey('${active.id}-${active.host.updatedAt}-${active.errorMessage}'),
                        session: active,
                        vault: widget.vault,
                        showLogs: _showConnLogs,
                        onToggleLogs: () => setState(() => _showConnLogs = !_showConnLogs),
                        onRetryWithHost: (updatedHost) async {
                          await widget.vault.saveHost(updatedHost);
                          await widget.terminalManager.reconnectSession(
                            active.id,
                            updatedHost: updatedHost,
                          );
                        },
                        onClose: () => widget.terminalManager.closeSession(active.id),
                      ),
                  ],
                ),
              ),
              // Non-overlapping Selection Action Bar (sits cleanly below terminal)
              AnimatedBuilder(
                animation: active.controller,
                builder: (ctx, _) {
                  final sel = active.controller.selection;
                  if (sel == null) return const SizedBox.shrink();
                  final isBlock = active.controller.selectionMode == SelectionMode.block;
                  return Container(
                    color: AppTheme.bgCanvas,
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(
                              children: [
                                TextButton.icon(
                                  onPressed: () async {
                                    final text = active.terminal.buffer.getText(sel);
                                    await Clipboard.setData(ClipboardData(text: text));
                                    active.controller.clearSelection();
                                    if (ctx.mounted) {
                                      ScaffoldMessenger.of(ctx).showSnackBar(
                                        SnackBar(
                                          content: Text('Copied ${text.length} chars to clipboard'),
                                          duration: const Duration(seconds: 2),
                                        ),
                                      );
                                    }
                                  },
                                  icon: const Icon(Icons.copy, size: 16, color: AppTheme.emerald),
                                  label: const Text(
                                    'Copy',
                                    style: TextStyle(color: AppTheme.emerald, fontWeight: FontWeight.bold),
                                  ),
                                ),
                                TextButton.icon(
                                  onPressed: () async {
                                    final data = await Clipboard.getData(Clipboard.kTextPlain);
                                    if (data?.text != null && data!.text!.isNotEmpty) {
                                      widget.terminalManager.sendInput(active.id, data.text!);
                                    }
                                    active.controller.clearSelection();
                                  },
                                  icon: const Icon(Icons.content_paste, size: 16, color: AppTheme.textPrimary),
                                  label: const Text('Paste', style: TextStyle(color: AppTheme.textPrimary)),
                                ),
                                TextButton(
                                  onPressed: () {
                                    active.controller.setSelectionMode(
                                      isBlock ? SelectionMode.line : SelectionMode.block,
                                    );
                                  },
                                  child: Text(
                                    isBlock ? 'Mode: Block' : 'Mode: Line',
                                    style: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.close, size: 18, color: AppTheme.textMuted),
                          tooltip: 'Clear Selection',
                          onPressed: () => active.controller.clearSelection(),
                        ),
                      ],
                    ),
                  );
                },
              ),
              // 2-Row Fixed Quick Keys Bar (No Horizontal Scroll)
              Container(
                color: AppTheme.bgCard,
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 5),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: _QuickKeyBtn(
                            label: 'CTRL',
                            active: active.ctrlSticky,
                            onTap: () {
                              setState(() => active.ctrlSticky = !active.ctrlSticky);
                            },
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: 'ALT',
                            active: active.altSticky,
                            onTap: () {
                              setState(() => active.altSticky = !active.altSticky);
                            },
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: 'ESC',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x1b'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: 'TAB',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\t'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: '^C',
                            danger: true,
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x03'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: '^D',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x04'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: '^L',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x0c'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: '^Z',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x1a'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 5),
                    Row(
                      children: [
                        Expanded(
                          child: _QuickKeyBtn(label: '|', onTap: () => _sendWithModifiers(active, '|')),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(label: '/', onTap: () => _sendWithModifiers(active, '/')),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(label: '-', onTap: () => _sendWithModifiers(active, '-')),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(label: '~', onTap: () => _sendWithModifiers(active, '~')),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: 'Home',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x1b[H'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: 'End',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x1b[F'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: '↑',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x1b[A'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: '↓',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x1b[B'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: '←',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x1b[D'),
                          ),
                        ),
                        Expanded(
                          child: _QuickKeyBtn(
                            label: '→',
                            onTap: () => widget.terminalManager.sendInput(active.id, '\x1b[C'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              // Bottom Horizontally Scrollable Terminal Tabs (like Desktop)
              Container(
                decoration: const BoxDecoration(
                  color: AppTheme.bgCanvas,
                  border: Border(top: BorderSide(color: AppTheme.borderSubtle)),
                ),
                child: SafeArea(
                  top: false,
                  child: SizedBox(
                    height: 44,
                    child: Row(
                      children: [
                        Expanded(
                          child: ListView.builder(
                            scrollDirection: Axis.horizontal,
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 5),
                            itemCount: sessions.length,
                            itemBuilder: (ctx, i) {
                              final s = sessions[i];
                              final isActive = s.id == active.id;
                              return Padding(
                                padding: const EdgeInsets.only(right: 6),
                                child: InkWell(
                                  borderRadius: BorderRadius.circular(10),
                                  onTap: () => widget.terminalManager.selectSession(s.id),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 10),
                                    decoration: BoxDecoration(
                                      color: isActive ? AppTheme.bgCard : Colors.transparent,
                                      borderRadius: BorderRadius.circular(10),
                                      border: Border.all(
                                        color: isActive ? AppTheme.emerald.withValues(alpha: 0.6) : AppTheme.borderSubtle,
                                      ),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        OsDistroIcon(distro: s.host.osDistro, size: 14),
                                        const SizedBox(width: 6),
                                        Icon(Icons.circle, size: 7, color: _statusColor(s.status)),
                                        const SizedBox(width: 5),
                                        Text(
                                          s.host.name,
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: isActive ? FontWeight.bold : FontWeight.normal,
                                            color: isActive ? AppTheme.textPrimary : AppTheme.textMuted,
                                          ),
                                        ),
                                        const SizedBox(width: 6),
                                        InkWell(
                                          onTap: () => widget.terminalManager.closeSession(s.id),
                                          child: const Icon(Icons.close, size: 14, color: AppTheme.textMuted),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.add, size: 20, color: AppTheme.emerald),
                          tooltip: 'Open New Terminal Tab',
                          onPressed: () => _showHostPicker(context),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  void _sendWithModifiers(TerminalSessionState active, String ch) {
    String out = ch;
    if (active.altSticky) {
      out = '\x1b$out';
      setState(() => active.altSticky = false);
    }
    if (active.ctrlSticky) {
      setState(() => active.ctrlSticky = false);
    }
    widget.terminalManager.sendInput(active.id, out);
  }
}

class _ConnectingStepperOverlay extends StatelessWidget {
  final TerminalSessionState session;
  final bool showLogs;
  final VoidCallback onToggleLogs;
  final VoidCallback onCancel;

  const _ConnectingStepperOverlay({
    required this.session,
    required this.showLogs,
    required this.onToggleLogs,
    required this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    final step = session.connectStep;
    return Container(
      color: AppTheme.bgCanvas.withValues(alpha: 0.96),
      alignment: Alignment.center,
      padding: const EdgeInsets.all(18),
      child: SingleChildScrollView(
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    OsDistroIcon(distro: session.host.osDistro, size: 32),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            session.host.name,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                          ),
                          Text(
                            'SSH ${session.host.username}@${session.host.hostname}:${session.host.port}',
                            style: const TextStyle(fontFamily: 'monospace', fontSize: 11, color: AppTheme.textMuted),
                          ),
                        ],
                      ),
                    ),
                    OutlinedButton(
                      onPressed: onToggleLogs,
                      child: Text(showLogs ? 'Hide logs' : 'Show logs', style: const TextStyle(fontSize: 12)),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    CircleAvatar(
                      radius: 13,
                      backgroundColor: step >= 1 ? const Color(0xFF3B82F6) : AppTheme.bgCanvas,
                      child: const Icon(Icons.electrical_services, size: 14, color: Colors.white),
                    ),
                    Expanded(
                      child: Container(
                        height: 2,
                        color: step >= 2 ? const Color(0xFF3B82F6) : AppTheme.borderSubtle,
                      ),
                    ),
                    CircleAvatar(
                      radius: 13,
                      backgroundColor: step >= 2 ? AppTheme.emerald : AppTheme.bgCanvas,
                      child: Icon(
                        Icons.fingerprint,
                        size: 15,
                        color: step >= 2 ? Colors.black : AppTheme.textMuted,
                      ),
                    ),
                    Expanded(
                      child: Container(
                        height: 2,
                        color: step >= 3 ? AppTheme.emerald : AppTheme.borderSubtle,
                      ),
                    ),
                    CircleAvatar(
                      radius: 13,
                      backgroundColor: step >= 3 ? AppTheme.emerald : AppTheme.bgCanvas,
                      child: Icon(
                        Icons.terminal,
                        size: 14,
                        color: step >= 3 ? Colors.black : AppTheme.textMuted,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                const Center(
                  child: Text(
                    'Establishing Encrypted SSH Session...',
                    style: TextStyle(fontWeight: FontWeight.w600, color: AppTheme.emerald),
                  ),
                ),
                if (showLogs) ...[
                  const SizedBox(height: 12),
                  Container(
                    constraints: const BoxConstraints(maxHeight: 110),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppTheme.bgCanvas,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: AppTheme.borderSubtle),
                    ),
                    child: ListView(
                      shrinkWrap: true,
                      children: session.logs
                          .map((l) => Text(l, style: const TextStyle(fontFamily: 'monospace', fontSize: 10, color: AppTheme.textMuted)))
                          .toList(),
                    ),
                  ),
                ],
                const SizedBox(height: 16),
                Align(
                  alignment: Alignment.centerRight,
                  child: OutlinedButton(
                    onPressed: onCancel,
                    child: const Text('Cancel'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _FingerprintChangedOverlay extends StatelessWidget {
  final TerminalSessionState session;
  final HostKeyMismatchException mismatch;
  final bool showLogs;
  final VoidCallback onToggleLogs;
  final VoidCallback onRenewKey;
  final VoidCallback onCancel;

  const _FingerprintChangedOverlay({
    required this.session,
    required this.mismatch,
    required this.showLogs,
    required this.onToggleLogs,
    required this.onRenewKey,
    required this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      color: AppTheme.bgCanvas.withValues(alpha: 0.96),
      alignment: Alignment.center,
      padding: const EdgeInsets.all(18),
      child: SingleChildScrollView(
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    OsDistroIcon(distro: session.host.osDistro, size: 32),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            mismatch.hostname,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                          ),
                          Text(
                            'SSH ${mismatch.hostname}:${mismatch.port}',
                            style: const TextStyle(fontFamily: 'monospace', fontSize: 11, color: AppTheme.textMuted),
                          ),
                        ],
                      ),
                    ),
                    OutlinedButton(
                      onPressed: onToggleLogs,
                      child: Text(showLogs ? 'Hide logs' : 'Show logs', style: const TextStyle(fontSize: 12)),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                // 3-Step Visual Stepper: Socket -> Fingerprint -> Shell
                Row(
                  children: [
                    const CircleAvatar(
                      radius: 13,
                      backgroundColor: Color(0xFF3B82F6),
                      child: Icon(Icons.electrical_services, size: 14, color: Colors.white),
                    ),
                    Expanded(child: Container(height: 2, color: const Color(0xFF3B82F6))),
                    const CircleAvatar(
                      radius: 13,
                      backgroundColor: Colors.amber,
                      child: Icon(Icons.fingerprint, size: 15, color: Colors.black),
                    ),
                    Expanded(child: Container(height: 2, color: AppTheme.borderSubtle)),
                    const CircleAvatar(
                      radius: 13,
                      backgroundColor: AppTheme.bgCanvas,
                      child: Icon(Icons.terminal, size: 14, color: AppTheme.textMuted),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                Text(
                  'The fingerprint for ${mismatch.hostname} has changed',
                  style: const TextStyle(color: Colors.redAccent, fontWeight: FontWeight.bold, fontSize: 15),
                ),
                const SizedBox(height: 8),
                Text(
                  'Server mungkin baru di-reset/reinstall atau kunci host (${mismatch.keyType}) berubah.',
                  style: const TextStyle(color: AppTheme.textMuted, fontSize: 13),
                ),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppTheme.bgCanvas,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: AppTheme.borderSubtle),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'New ${mismatch.keyType} fingerprint:',
                        style: const TextStyle(color: AppTheme.textMuted, fontSize: 11),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        mismatch.actualFingerprint,
                        style: const TextStyle(fontFamily: 'monospace', fontSize: 12, color: AppTheme.emerald),
                      ),
                    ],
                  ),
                ),
                if (showLogs) ...[
                  const SizedBox(height: 10),
                  Container(
                    constraints: const BoxConstraints(maxHeight: 100),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppTheme.bgCanvas,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: AppTheme.borderSubtle),
                    ),
                    child: ListView(
                      shrinkWrap: true,
                      children: session.logs
                          .map((l) => Text(l, style: const TextStyle(fontFamily: 'monospace', fontSize: 10, color: AppTheme.textMuted)))
                          .toList(),
                    ),
                  ),
                ],
                const SizedBox(height: 18),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  alignment: WrapAlignment.spaceBetween,
                  children: [
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF2563EB),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                      ),
                      onPressed: onRenewKey,
                      child: const Text('Renew Key & Connect', style: TextStyle(fontWeight: FontWeight.bold)),
                    ),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.redAccent.withValues(alpha: 0.2),
                        foregroundColor: Colors.redAccent,
                        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                      ),
                      onPressed: onCancel,
                      child: const Text('Cancel', style: TextStyle(fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _QuickKeyBtn extends StatelessWidget {
  final String label;
  final VoidCallback onTap;
  final bool danger;
  final bool active;

  const _QuickKeyBtn({
    required this.label,
    required this.onTap,
    this.danger = false,
    this.active = false,
  });

  @override
  Widget build(BuildContext context) {
    final bg = active
        ? AppTheme.emerald.withValues(alpha: 0.25)
        : (danger ? Colors.redAccent.withValues(alpha: 0.18) : AppTheme.bgCanvas);
    final border = active
        ? AppTheme.emerald
        : (danger ? Colors.redAccent.withValues(alpha: 0.45) : AppTheme.borderSubtle);
    final textColor = active
        ? AppTheme.emerald
        : (danger ? Colors.redAccent : AppTheme.textPrimary);

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 2),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(7),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 6),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(7),
            border: Border.all(color: border),
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontFamily: 'monospace',
              fontSize: 10,
              fontWeight: FontWeight.w700,
              color: textColor,
            ),
          ),
        ),
      ),
    );
  }
}

class _ConnectionErrorRecoveryOverlay extends StatefulWidget {
  final TerminalSessionState session;
  final VaultStorageService vault;
  final bool showLogs;
  final VoidCallback onToggleLogs;
  final Future<void> Function(HostConfig updatedHost) onRetryWithHost;
  final VoidCallback onClose;

  const _ConnectionErrorRecoveryOverlay({
    super.key,
    required this.session,
    required this.vault,
    required this.showLogs,
    required this.onToggleLogs,
    required this.onRetryWithHost,
    required this.onClose,
  });

  @override
  State<_ConnectionErrorRecoveryOverlay> createState() => _ConnectionErrorRecoveryOverlayState();
}

class _ConnectionErrorRecoveryOverlayState extends State<_ConnectionErrorRecoveryOverlay> {
  late final TextEditingController _userCtrl;
  late final TextEditingController _portCtrl;
  late final TextEditingController _passCtrl;
  late final TextEditingController _passphraseCtrl;
  String? _selectedKeyId;
  bool _obscure = true;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _userCtrl = TextEditingController();
    _portCtrl = TextEditingController();
    _passCtrl = TextEditingController();
    _passphraseCtrl = TextEditingController();
    _syncFromHost();
  }

  void _syncFromHost() {
    final host = widget.session.host;
    _userCtrl.text = host.username;
    _portCtrl.text = host.port.toString();
    _passCtrl.text = host.password ?? '';
    _passphraseCtrl.text = host.passphrase ?? '';
    _selectedKeyId = host.privateKeyId;
    if (_selectedKeyId != null && !widget.vault.keys.any((k) => k.id == _selectedKeyId)) {
      _selectedKeyId = null;
    }
  }

  @override
  void didUpdateWidget(covariant _ConnectionErrorRecoveryOverlay oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.session.id != widget.session.id ||
        oldWidget.session.host.updatedAt != widget.session.host.updatedAt) {
      _syncFromHost();
    }
  }

  @override
  void dispose() {
    _userCtrl.dispose();
    _portCtrl.dispose();
    _passCtrl.dispose();
    _passphraseCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final host = widget.session.host;
    return Container(
      color: AppTheme.bgCanvas.withValues(alpha: 0.94),
      alignment: Alignment.center,
      padding: const EdgeInsets.all(16),
      child: SingleChildScrollView(
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    OsDistroIcon(distro: host.osDistro, size: 28),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${host.name} • Connection Failed',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                          ),
                          Text(
                            'SSH ${host.hostname}:${host.port}',
                            style: const TextStyle(fontFamily: 'monospace', fontSize: 11, color: AppTheme.textMuted),
                          ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: widget.onToggleLogs,
                      child: Text(widget.showLogs ? 'Hide Logs' : 'Show Logs', style: const TextStyle(fontSize: 12)),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.redAccent.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: Colors.redAccent.withValues(alpha: 0.35)),
                  ),
                  child: Text(
                    widget.session.errorMessage ?? 'Connection closed or authentication failed.',
                    style: const TextStyle(color: Colors.redAccent, fontFamily: 'monospace', fontSize: 11),
                  ),
                ),
                if (widget.showLogs) ...[
                  const SizedBox(height: 10),
                  Container(
                    constraints: const BoxConstraints(maxHeight: 110),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppTheme.bgCanvas,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: AppTheme.borderSubtle),
                    ),
                    child: ListView(
                      shrinkWrap: true,
                      children: widget.session.logs
                          .map((l) => Text(l, style: const TextStyle(fontFamily: 'monospace', fontSize: 10, color: AppTheme.textMuted)))
                          .toList(),
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      flex: 2,
                      child: TextField(
                        controller: _userCtrl,
                        decoration: const InputDecoration(labelText: 'Username', isDense: true),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: _portCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Port', isDense: true),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _selectedKeyId != null ? _passphraseCtrl : _passCtrl,
                  obscureText: _obscure,
                  decoration: InputDecoration(
                    labelText: _selectedKeyId != null ? 'Key Passphrase (if encrypted)' : 'SSH Password',
                    isDense: true,
                    suffixIcon: IconButton(
                      icon: Icon(_obscure ? Icons.visibility_off : Icons.visibility, size: 18),
                      onPressed: () => setState(() => _obscure = !_obscure),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String?>(
                  isExpanded: true,
                  initialValue: _selectedKeyId,
                  decoration: const InputDecoration(labelText: 'SSH Keychain', isDense: true),
                  items: [
                    const DropdownMenuItem<String?>(value: null, child: Text('None (Password Auth)')),
                    ...widget.vault.keys.map(
                      (k) => DropdownMenuItem<String?>(value: k.id, child: Text('${k.name} (${k.keyType})')),
                    ),
                  ],
                  onChanged: (v) => setState(() => _selectedKeyId = v),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    OutlinedButton(
                      onPressed: widget.onClose,
                      child: const Text('Close'),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.emerald,
                          foregroundColor: const Color(0xFF022C22),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                        ),
                        onPressed: _busy
                            ? null
                            : () async {
                                setState(() => _busy = true);
                                final usingKey = _selectedKeyId != null;
                                final updated = host.copyWith(
                                  username: _userCtrl.text.trim().isEmpty ? 'root' : _userCtrl.text.trim(),
                                  port: int.tryParse(_portCtrl.text.trim()) ?? 22,
                                  password: usingKey ? null : _passCtrl.text,
                                  clearPassword: usingKey,
                                  privateKeyId: _selectedKeyId,
                                  clearPrivateKeyId: !usingKey,
                                  passphrase: usingKey ? _passphraseCtrl.text : null,
                                  clearPassphrase: !usingKey,
                                  authType: usingKey ? 'privateKey' : 'password',
                                  updatedAt: DateTime.now().toUtc().toIso8601String(),
                                );
                                await widget.onRetryWithHost(updated);
                                if (mounted) setState(() => _busy = false);
                              },
                        icon: const Icon(Icons.refresh, size: 18),
                        label: Text(
                          _busy ? 'Retrying...' : 'Retry & Save',
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
