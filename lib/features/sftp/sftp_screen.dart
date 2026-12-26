import 'package:dartssh2/dartssh2.dart';
import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/vault_models.dart';
import '../../data/services/ssh_session_service.dart';
import '../../data/services/vault_storage_service.dart';

class SftpScreen extends StatefulWidget {
  final HostConfig? initialHost;
  final VaultStorageService vault;

  const SftpScreen({super.key, this.initialHost, required this.vault});

  @override
  State<SftpScreen> createState() => _SftpScreenState();
}

class _SftpScreenState extends State<SftpScreen> {
  HostConfig? _host;
  SSHClient? _client;
  SftpClient? _sftp;
  String _currentPath = '/';
  List<SftpName> _entries = [];
  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _host = widget.initialHost;
    if (_host != null) {
      _loadDirectory(_host!);
    }
  }

  Future<void> _selectHost(HostConfig host) async {
    _sftp = null;
    _client?.close();
    _client = null;
    setState(() {
      _host = host;
      _currentPath = host.username == 'root' ? '/root' : '/home/${host.username}';
    });
    await _loadDirectory(host, _currentPath);
  }

  Future<void> _loadDirectory(HostConfig host, [String? path]) async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      _client ??= await SshSessionService.connect(host, widget.vault);
      _sftp ??= await _client!.sftp();
      final targetPath = path ?? (host.username == 'root' ? '/root' : '/home/${host.username}');
      final list = await _sftp!.listdir(targetPath);
      list.sort((a, b) {
        final aDir = a.attr.isDirectory;
        final bDir = b.attr.isDirectory;
        if (aDir != bDir) return aDir ? -1 : 1;
        return a.filename.compareTo(b.filename);
      });
      if (mounted) {
        setState(() {
          _currentPath = targetPath;
          _entries = list.where((e) => e.filename != '.' && e.filename != '..').toList();
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = e.toString();
        });
      }
    }
  }

  Future<void> _createDirectory() async {
    if (_sftp == null || _host == null) return;
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.bgCard,
        title: const Text('New Folder'),
        content: TextField(
          controller: ctrl,
          autofocus: true,
          decoration: const InputDecoration(labelText: 'Folder Name'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Create')),
        ],
      ),
    );
    if (ok == true && ctrl.text.trim().isNotEmpty) {
      final newPath = _currentPath == '/' ? '/${ctrl.text.trim()}' : '$_currentPath/${ctrl.text.trim()}';
      await _sftp!.mkdir(newPath);
      await _loadDirectory(_host!, _currentPath);
    }
  }

  @override
  void dispose() {
    _client?.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_host == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('SFTP File Manager', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18))),
        body: widget.vault.hosts.isEmpty
            ? const Center(
                child: Text('Add a server host first to browse SFTP files.', style: TextStyle(color: AppTheme.textMuted)),
              )
            : ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: widget.vault.hosts.length,
                separatorBuilder: (_, __) => const SizedBox(height: 8),
                itemBuilder: (ctx, i) {
                  final h = widget.vault.hosts[i];
                  return Card(
                    child: ListTile(
                      leading: const Icon(Icons.folder_shared_outlined, color: AppTheme.emerald),
                      title: Text(h.name, style: const TextStyle(fontWeight: FontWeight.bold)),
                      subtitle: Text('${h.username}@${h.hostname}:${h.port}', style: const TextStyle(fontFamily: 'monospace', fontSize: 12)),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => _selectHost(h),
                    ),
                  );
                },
              ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text('SFTP: ${_host!.name}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.create_new_folder_outlined),
            tooltip: 'New Folder',
            onPressed: _createDirectory,
          ),
          IconButton(
            icon: const Icon(Icons.arrow_upward),
            tooltip: 'Parent Directory',
            onPressed: () {
              final idx = _currentPath.lastIndexOf('/');
              final parent = idx <= 0 ? '/' : _currentPath.substring(0, idx);
              _loadDirectory(_host!, parent);
            },
          ),
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => _loadDirectory(_host!, _currentPath),
          ),
        ],
      ),
      body: Column(
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            color: AppTheme.bgCard,
            child: Text(_currentPath, style: const TextStyle(fontFamily: 'monospace', fontSize: 12, color: AppTheme.emerald)),
          ),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text(_error!, style: const TextStyle(color: Colors.redAccent, fontSize: 12)),
            ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : ListView.builder(
                    itemCount: _entries.length,
                    itemBuilder: (ctx, idx) {
                      final entry = _entries[idx];
                      final isDir = entry.attr.isDirectory;
                      return ListTile(
                        leading: Icon(
                          isDir ? Icons.folder : Icons.insert_drive_file_outlined,
                          color: isDir ? AppTheme.emerald : AppTheme.textMuted,
                        ),
                        title: Text(entry.filename, style: const TextStyle(fontSize: 14)),
                        subtitle: Text(
                          isDir ? 'Directory' : '${entry.attr.size ?? 0} bytes',
                          style: const TextStyle(fontSize: 11, color: AppTheme.textMuted, fontFamily: 'monospace'),
                        ),
                        trailing: IconButton(
                          icon: const Icon(Icons.delete_outline, size: 18, color: Colors.redAccent),
                          onPressed: () async {
                            final target = _currentPath == '/' ? '/${entry.filename}' : '$_currentPath/${entry.filename}';
                            try {
                              if (isDir) {
                                await _sftp?.rmdir(target);
                              } else {
                                await _sftp?.remove(target);
                              }
                              await _loadDirectory(_host!, _currentPath);
                            } catch (e) {
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Delete failed: $e')));
                              }
                            }
                          },
                        ),
                        onTap: isDir
                            ? () {
                                final next = _currentPath == '/'
                                    ? '/${entry.filename}'
                                    : '$_currentPath/${entry.filename}';
                                _loadDirectory(_host!, next);
                              }
                            : null,
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
