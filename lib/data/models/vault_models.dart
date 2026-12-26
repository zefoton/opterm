class HostConfig {
  final String id;
  final String name;
  final String hostname;
  final int port;
  final String username;
  final String authType;
  final String? password;
  final String? privateKeyId;
  final String? passphrase;
  final String? groupId;
  final String? osDistro;
  final String? startupScript;
  final String createdAt;
  final String updatedAt;

  const HostConfig({
    required this.id,
    required this.name,
    required this.hostname,
    this.port = 22,
    this.username = 'root',
    this.authType = 'password',
    this.password,
    this.privateKeyId,
    this.passphrase,
    this.groupId,
    this.osDistro,
    this.startupScript,
    required this.createdAt,
    required this.updatedAt,
  });

  HostConfig copyWith({
    String? id,
    String? name,
    String? hostname,
    int? port,
    String? username,
    String? authType,
    String? password,
    bool clearPassword = false,
    String? privateKeyId,
    bool clearPrivateKeyId = false,
    String? passphrase,
    bool clearPassphrase = false,
    String? groupId,
    String? osDistro,
    String? startupScript,
    String? createdAt,
    String? updatedAt,
  }) {
    return HostConfig(
      id: id ?? this.id,
      name: name ?? this.name,
      hostname: hostname ?? this.hostname,
      port: port ?? this.port,
      username: username ?? this.username,
      authType: authType ?? this.authType,
      password: clearPassword ? null : (password ?? this.password),
      privateKeyId: clearPrivateKeyId ? null : (privateKeyId ?? this.privateKeyId),
      passphrase: clearPassphrase ? null : (passphrase ?? this.passphrase),
      groupId: groupId ?? this.groupId,
      osDistro: osDistro ?? this.osDistro,
      startupScript: startupScript ?? this.startupScript,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  factory HostConfig.fromJson(Map<String, dynamic> json) => HostConfig(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        hostname: json['hostname']?.toString() ?? '',
        port: (json['port'] as num?)?.toInt() ?? 22,
        username: json['username']?.toString() ?? 'root',
        authType: json['authType']?.toString() ?? 'password',
        password: json['password']?.toString(),
        privateKeyId: json['privateKeyId']?.toString(),
        passphrase: json['passphrase']?.toString(),
        groupId: json['groupId']?.toString(),
        osDistro: json['osDistro']?.toString(),
        startupScript: json['startupScript']?.toString(),
        createdAt: json['createdAt']?.toString() ?? DateTime.now().toUtc().toIso8601String(),
        updatedAt: json['updatedAt']?.toString() ?? DateTime.now().toUtc().toIso8601String(),
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'hostname': hostname,
        'port': port,
        'username': username,
        'authType': authType,
        'password': password,
        'privateKeyId': privateKeyId,
        'passphrase': passphrase,
        'groupId': groupId,
        'osDistro': osDistro,
        'startupScript': startupScript,
        'createdAt': createdAt,
        'updatedAt': updatedAt,
      };
}

class HostGroup {
  final String id;
  final String name;
  final String? description;
  final String? color;

  const HostGroup({required this.id, required this.name, this.description, this.color});

  factory HostGroup.fromJson(Map<String, dynamic> json) => HostGroup(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        description: json['description']?.toString(),
        color: json['color']?.toString(),
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'description': description,
        'color': color,
      };
}

class SshKeyItem {
  final String id;
  final String name;
  final String keyType;
  final String publicKey;
  final String privateKey;
  final String fingerprint;
  final String createdAt;

  const SshKeyItem({
    required this.id,
    required this.name,
    required this.keyType,
    required this.publicKey,
    required this.privateKey,
    required this.fingerprint,
    required this.createdAt,
  });

  factory SshKeyItem.fromJson(Map<String, dynamic> json) => SshKeyItem(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        keyType: json['keyType']?.toString() ?? 'ed25519',
        publicKey: json['publicKey']?.toString() ?? '',
        privateKey: json['privateKey']?.toString() ?? '',
        fingerprint: json['fingerprint']?.toString() ?? '',
        createdAt: json['createdAt']?.toString() ?? '',
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'keyType': keyType,
        'publicKey': publicKey,
        'privateKey': privateKey,
        'fingerprint': fingerprint,
        'createdAt': createdAt,
      };
}

class SnippetItem {
  final String id;
  final String title;
  final String command;
  final List<String> tags;
  final String? description;

  const SnippetItem({
    required this.id,
    required this.title,
    required this.command,
    this.tags = const [],
    this.description,
  });

  factory SnippetItem.fromJson(Map<String, dynamic> json) => SnippetItem(
        id: json['id']?.toString() ?? '',
        title: json['title']?.toString() ?? '',
        command: json['command']?.toString() ?? '',
        tags: (json['tags'] as List?)?.map((e) => e.toString()).toList() ?? const [],
        description: json['description']?.toString(),
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'command': command,
        'tags': tags,
        'description': description,
      };
}

class PortForwardRule {
  final String id;
  final String name;
  final String hostId;
  final String forwardType; // "local" | "remote" | "dynamic"
  final int localPort;
  final String remoteHost;
  final int remotePort;

  const PortForwardRule({
    required this.id,
    required this.name,
    required this.hostId,
    this.forwardType = 'local',
    required this.localPort,
    this.remoteHost = '127.0.0.1',
    required this.remotePort,
  });

  factory PortForwardRule.fromJson(Map<String, dynamic> json) => PortForwardRule(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        hostId: json['hostId']?.toString() ?? '',
        forwardType: json['forwardType']?.toString() ?? 'local',
        localPort: (json['localPort'] as num?)?.toInt() ?? 8080,
        remoteHost: json['remoteHost']?.toString() ?? '127.0.0.1',
        remotePort: (json['remotePort'] as num?)?.toInt() ?? 80,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'hostId': hostId,
        'forwardType': forwardType,
        'localPort': localPort,
        'remoteHost': remoteHost,
        'remotePort': remotePort,
        'active': false,
        'status': 'stopped',
        'bytesTransferred': 0,
        'bytesSent': 0,
        'bytesReceived': 0,
      };
}

class KnownHostItem {
  final String id;
  final String hostname;
  final int port;
  final String keyType;
  final String fingerprint;
  final bool trusted;
  final String firstSeen;

  const KnownHostItem({
    required this.id,
    required this.hostname,
    required this.port,
    required this.keyType,
    required this.fingerprint,
    required this.trusted,
    required this.firstSeen,
  });

  factory KnownHostItem.fromJson(Map<String, dynamic> json) => KnownHostItem(
        id: json['id']?.toString() ?? '',
        hostname: json['hostname']?.toString() ?? '',
        port: (json['port'] as num?)?.toInt() ?? 22,
        keyType: json['keyType']?.toString() ?? '',
        fingerprint: json['fingerprint']?.toString() ?? '',
        trusted: json['trusted'] == true,
        firstSeen: json['firstSeen']?.toString() ?? '',
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'hostname': hostname,
        'port': port,
        'keyType': keyType,
        'fingerprint': fingerprint,
        'trusted': trusted,
        'firstSeen': firstSeen,
      };
}

class MobileSettings {
  final String terminalThemeId;
  final double fontSize;
  final int keepAliveSeconds;
  final bool verifyHostKey;

  const MobileSettings({
    this.terminalThemeId = 'emerald',
    this.fontSize = 13.0,
    this.keepAliveSeconds = 15,
    this.verifyHostKey = true,
  });

  MobileSettings copyWith({
    String? terminalThemeId,
    double? fontSize,
    int? keepAliveSeconds,
    bool? verifyHostKey,
  }) =>
      MobileSettings(
        terminalThemeId: terminalThemeId ?? this.terminalThemeId,
        fontSize: fontSize ?? this.fontSize,
        keepAliveSeconds: keepAliveSeconds ?? this.keepAliveSeconds,
        verifyHostKey: verifyHostKey ?? this.verifyHostKey,
      );

  factory MobileSettings.fromJson(Map<String, dynamic> json) => MobileSettings(
        terminalThemeId: json['terminalThemeId']?.toString() ?? 'emerald',
        fontSize: (json['fontSize'] as num?)?.toDouble() ?? 13.0,
        keepAliveSeconds: (json['keepAliveSeconds'] as num?)?.toInt() ?? 15,
        verifyHostKey: json['verifyHostKey'] != false,
      );

  Map<String, dynamic> toJson() => {
        'terminalThemeId': terminalThemeId,
        'fontSize': fontSize,
        'keepAliveSeconds': keepAliveSeconds,
        'verifyHostKey': verifyHostKey,
      };
}

class DeviceIdentity {
  final String deviceId;
  final String deviceName;
  final String platform;

  const DeviceIdentity({
    required this.deviceId,
    required this.deviceName,
    required this.platform,
  });

  DeviceIdentity copyWith({String? deviceName}) => DeviceIdentity(
        deviceId: deviceId,
        deviceName: deviceName ?? this.deviceName,
        platform: platform,
      );

  factory DeviceIdentity.fromJson(Map<String, dynamic> json) => DeviceIdentity(
        deviceId: json['deviceId']?.toString() ?? '',
        deviceName: json['deviceName']?.toString() ?? 'OpTerm Mobile',
        platform: json['platform']?.toString() ?? 'android',
      );

  Map<String, dynamic> toJson() => {
        'deviceId': deviceId,
        'deviceName': deviceName,
        'platform': platform,
      };
}

class LinkedDeviceItem {
  final String deviceId;
  final String deviceName;
  final String platform;
  final String lastIp;
  final int port;
  final String sharedKey;
  final String? lastSyncedAt;
  final String? lastVaultHash;

  const LinkedDeviceItem({
    required this.deviceId,
    required this.deviceName,
    required this.platform,
    required this.lastIp,
    this.port = 42890,
    required this.sharedKey,
    this.lastSyncedAt,
    this.lastVaultHash,
  });

  LinkedDeviceItem copyWith({
    String? deviceName,
    String? lastIp,
    int? port,
    String? lastSyncedAt,
    String? lastVaultHash,
  }) =>
      LinkedDeviceItem(
        deviceId: deviceId,
        deviceName: deviceName ?? this.deviceName,
        platform: platform,
        lastIp: lastIp ?? this.lastIp,
        port: port ?? this.port,
        sharedKey: sharedKey,
        lastSyncedAt: lastSyncedAt ?? this.lastSyncedAt,
        lastVaultHash: lastVaultHash ?? this.lastVaultHash,
      );

  factory LinkedDeviceItem.fromJson(Map<String, dynamic> json) => LinkedDeviceItem(
        deviceId: json['deviceId']?.toString() ?? '',
        deviceName: json['deviceName']?.toString() ?? 'OpTerm Device',
        platform: json['platform']?.toString() ?? 'desktop',
        lastIp: json['lastIp']?.toString() ?? '',
        port: (json['port'] as num?)?.toInt() ?? 42890,
        sharedKey: json['sharedKey']?.toString() ?? '',
        lastSyncedAt: json['lastSyncedAt']?.toString(),
        lastVaultHash: json['lastVaultHash']?.toString(),
      );

  Map<String, dynamic> toJson() => {
        'deviceId': deviceId,
        'deviceName': deviceName,
        'platform': platform,
        'lastIp': lastIp,
        'port': port,
        'sharedKey': sharedKey,
        'lastSyncedAt': lastSyncedAt,
        'lastVaultHash': lastVaultHash,
      };
}

class SyncVaultPayload {
  final List<HostConfig> hosts;
  final List<HostGroup> groups;
  final List<SshKeyItem> keys;
  final List<SnippetItem> snippets;
  final List<KnownHostItem> knownHosts;
  final List<Map<String, dynamic>> workspaces;
  final List<PortForwardRule> forwards;

  const SyncVaultPayload({
    required this.hosts,
    required this.groups,
    required this.keys,
    required this.snippets,
    required this.knownHosts,
    this.workspaces = const [],
    this.forwards = const [],
  });

  factory SyncVaultPayload.fromJson(Map<String, dynamic> json) => SyncVaultPayload(
        hosts: (json['hosts'] as List? ?? [])
            .map((e) => HostConfig.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        groups: (json['groups'] as List? ?? [])
            .map((e) => HostGroup.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        keys: (json['keys'] as List? ?? [])
            .map((e) => SshKeyItem.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        snippets: (json['snippets'] as List? ?? [])
            .map((e) => SnippetItem.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        knownHosts: (json['knownHosts'] as List? ?? [])
            .map((e) => KnownHostItem.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        workspaces: (json['workspaces'] as List? ?? [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList(),
        forwards: (json['forwards'] as List? ?? [])
            .map((e) => PortForwardRule.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );

  Map<String, dynamic> toJson() => {
        'hosts': hosts.map((e) => e.toJson()).toList(),
        'groups': groups.map((e) => e.toJson()).toList(),
        'keys': keys.map((e) => e.toJson()).toList(),
        'snippets': snippets.map((e) => e.toJson()).toList(),
        'knownHosts': knownHosts.map((e) => e.toJson()).toList(),
        'workspaces': workspaces,
        'forwards': forwards.map((e) => e.toJson()).toList(),
      };
}
