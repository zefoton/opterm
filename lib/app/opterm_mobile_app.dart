import 'package:flutter/material.dart';
import '../core/theme/app_theme.dart';
import '../data/services/port_forward_service.dart';
import '../data/services/terminal_manager_service.dart';
import '../data/services/vault_storage_service.dart';
import '../data/services/wifi_sync_service.dart';
import '../features/home/home_screen.dart';
import '../features/more/more_screen.dart';
import '../features/terminal/terminal_hub_screen.dart';

class OpTermMobileApp extends StatefulWidget {
  const OpTermMobileApp({super.key});

  @override
  State<OpTermMobileApp> createState() => _OpTermMobileAppState();
}

class _OpTermMobileAppState extends State<OpTermMobileApp> with WidgetsBindingObserver {
  final VaultStorageService _vault = VaultStorageService();
  late final TerminalManagerService _terminalManager;
  late final PortForwardService _forwardService;
  late final WifiSyncService _syncService;
  int _tabIndex = 0; // 0 = Home, 1 = Terminal, 2 = More

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _terminalManager = TerminalManagerService(_vault);
    _forwardService = PortForwardService(_vault);
    _syncService = WifiSyncService(_vault);
    _vault.load().then((_) {
      if (mounted) {
        _terminalManager.restoreSavedSessions();
      }
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _terminalManager.pingActiveSessions();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _syncService.dispose();
    _terminalManager.dispose();
    _forwardService.dispose();
    _vault.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'OpTerm by Zefoton',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.darkTheme(),
      home: AnimatedBuilder(
        animation: Listenable.merge([_vault, _terminalManager]),
        builder: (context, _) {
          if (!_vault.loaded) {
            return const Scaffold(
              body: Center(child: CircularProgressIndicator()),
            );
          }

          final pages = [
            HomeScreen(
              vault: _vault,
              terminalManager: _terminalManager,
              forwardService: _forwardService,
              onConnectTerminal: (host) {
                _terminalManager.openSession(host);
                setState(() => _tabIndex = 1);
              },
              onSwitchToTerminalTab: () => setState(() => _tabIndex = 1),
            ),
            TerminalHubScreen(
              vault: _vault,
              terminalManager: _terminalManager,
            ),
            MoreScreen(vault: _vault, syncService: _syncService),
          ];

          final activeCount = _terminalManager.sessions.length;
          final hideNavbar = _tabIndex == 1 && activeCount > 0 && !_terminalManager.viewListMode;

          return Scaffold(
            body: IndexedStack(index: _tabIndex, children: pages),
            bottomNavigationBar: hideNavbar
                ? null
                : NavigationBar(
                    selectedIndex: _tabIndex,
                    backgroundColor: AppTheme.bgCard,
                    indicatorColor: AppTheme.emerald.withValues(alpha: 0.2),
                    onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
                    destinations: [
                      const NavigationDestination(
                        icon: Icon(Icons.home_outlined),
                        selectedIcon: Icon(Icons.home),
                        label: 'Home',
                      ),
                      NavigationDestination(
                        icon: Badge(
                          isLabelVisible: activeCount > 0,
                          label: Text('$activeCount'),
                          backgroundColor: AppTheme.emerald,
                          textColor: const Color(0xFF022C22),
                          child: const Icon(Icons.terminal),
                        ),
                        label: 'Terminal',
                      ),
                      const NavigationDestination(
                        icon: Icon(Icons.more_horiz),
                        label: 'More',
                      ),
                    ],
                  ),
          );
        },
      ),
    );
  }
}
