<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Team;
use App\Models\Server;
use App\Models\PlatformRelease;
use App\Models\SystemSetting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Admin User (BEZN ID Standard)
        $admin = User::firstOrCreate(
            ['email' => 'nafiurohman@bezn.me'],
            [
                'name' => 'Nafiurohman',
                'password' => Hash::make('password123'),
                'bezn_id' => 'BEZN-ADM-001',
                'role' => 'admin',
                'api_token' => 'bezn_opterm_admin_token_2026',
            ]
        );

        // 2. Additional Team Users
        $budi = User::firstOrCreate(
            ['email' => 'budi.santoso@bezn.me'],
            [
                'name' => 'Budi Santoso',
                'password' => Hash::make('password123'),
                'bezn_id' => 'BEZN-USR-002',
                'role' => 'user',
                'api_token' => Str::random(40),
            ]
        );

        $tech = User::firstOrCreate(
            ['email' => 'technician@bezn.me'],
            [
                'name' => 'Andi Technician',
                'password' => Hash::make('password123'),
                'bezn_id' => 'BEZN-USR-003',
                'role' => 'user',
                'api_token' => Str::random(40),
            ]
        );

        // 3. Teams with Multi-Tenant Isolation
        $coreTeam = Team::firstOrCreate(
            ['slug' => 'core-infra'],
            [
                'name' => 'Core Infrastructure & DevOps',
                'description' => 'RS Petrokimia Gresik & Bezn Core Production Cluster',
                'owner_id' => $admin->id,
            ]
        );

        $coreTeam->members()->syncWithoutDetaching([
            $admin->id => ['role' => 'manager'],
            $budi->id => ['role' => 'manager'],
            $tech->id => ['role' => 'member'],
        ]);

        $hospitalTeam = Team::firstOrCreate(
            ['slug' => 'rspg-simrs'],
            [
                'name' => 'RSPG SIMRS & Clinical Network',
                'description' => 'Hospital Information Systems & Electronic Medical Records Vault',
                'owner_id' => $budi->id,
            ]
        );

        $hospitalTeam->members()->syncWithoutDetaching([
            $budi->id => ['role' => 'manager'],
            $tech->id => ['role' => 'member'],
        ]);

        // 4. Sample Team Servers
        Server::firstOrCreate(
            ['name' => 'RSPG Primary Database Cluster (PostgreSQL 16)'],
            [
                'team_id' => $hospitalTeam->id,
                'user_id' => $budi->id,
                'host' => '10.20.1.50',
                'port' => 22,
                'username' => 'postgres',
                'encrypted_payload' => json_encode([
                    'auth_type' => 'key',
                    'private_key' => '-----BEGIN OPENSSH PRIVATE KEY-----\nb3B0ZXJtLWVudGVycHJpc2Uta2V5\n-----END OPENSSH PRIVATE KEY-----',
                    'tags' => ['RSPG', 'Database', 'SIMRS', 'Critical'],
                    'notes' => 'PostgreSQL 16 High Availability cluster for hospital EMR.',
                ]),
                'is_team' => true,
            ]
        );

        Server::firstOrCreate(
            ['name' => 'Bezn Gateway Load Balancer (Nginx/HAProxy)'],
            [
                'team_id' => $coreTeam->id,
                'user_id' => $admin->id,
                'host' => '192.168.10.1',
                'port' => 2222,
                'username' => 'sysadmin',
                'encrypted_payload' => json_encode([
                    'auth_type' => 'password',
                    'password' => 'BeznVaultSecure2026!',
                    'tags' => ['Gateway', 'Core', 'Edge'],
                    'notes' => 'Primary ingress reverse proxy and DDoS protection edge.',
                ]),
                'is_team' => true,
            ]
        );

        // 5. Multi-Platform Releases (Version 1.0.1)
        $releases = [
            [
                'platform' => 'desktop',
                'display_name' => 'Windows (x64 Setup)',
                'version' => '1.0.1',
                'file_url' => '/downloads/OpTerm_1.4.3_x64-setup.exe',
                'sha256' => 'cc966aa00adc0af80c23c5f01b2066b50e4d3616fa2b1a7815e6c3d9ea3eb905',
                'changelog' => 'OpTerm v1.0.1 Enterprise Release: SQLCipher zero-knowledge local vault, deep-link SSO BEZN ID, and hybrid cloud team synchronization.',
                'is_active' => true,
            ],
            [
                'platform' => 'mobile',
                'display_name' => 'Android (ARM64 APK)',
                'version' => '1.0.1',
                'file_url' => '/downloads/OpTerm_1.3.5_arm64.apk',
                'sha256' => '9cd316fce53027e169a5c3e1be47af4675a5ef171bc53b9da9d2e073d1d5c628',
                'changelog' => 'OpTerm Mobile v1.0.1: Native QR pairing camera fix, team server vault sync, and edge-to-edge layout.',
                'is_active' => true,
            ],
            [
                'platform' => 'linux-deb',
                'display_name' => 'Linux (Debian / Ubuntu .deb)',
                'version' => '1.0.1',
                'file_url' => '/downloads/OpTerm_1.4.3_amd64.deb',
                'sha256' => 'ebccbd83dbdfa09b560988f5ad297c577f190b2af904e0629c855491cd674a4d',
                'changelog' => 'Native Debian package with pure-Rust russh backend and system secret service integration.',
                'is_active' => true,
            ],
            [
                'platform' => 'linux-appimage',
                'display_name' => 'Linux (Universal AppImage)',
                'version' => '1.0.1',
                'file_url' => '/downloads/OpTerm_1.4.3_amd64.AppImage',
                'sha256' => '3b99472d857818669c6224a76abbc0f70c1a353bf58a9860b010872ed1e63416',
                'changelog' => 'Portable universal standalone AppImage for all Linux distributions.',
                'is_active' => true,
            ],
            [
                'platform' => 'macos',
                'display_name' => 'macOS (Apple Silicon & Intel DMG)',
                'version' => '1.0.1',
                'file_url' => '/downloads/OpTerm_1.0.1_universal.dmg',
                'sha256' => null,
                'changelog' => 'Upcoming notarized macOS build with Apple Keychain integration.',
                'is_active' => false, // Inactive for toggle demonstration
            ],
            [
                'platform' => 'ios',
                'display_name' => 'iOS (Apple TestFlight)',
                'version' => '1.0.1',
                'file_url' => 'https://testflight.apple.com/join/opterm',
                'sha256' => null,
                'changelog' => 'OpTerm iOS TestFlight preview program.',
                'is_active' => false, // Inactive for toggle demonstration
            ],
        ];

        foreach ($releases as $rel) {
            PlatformRelease::updateOrCreate(['platform' => $rel['platform']], $rel);
        }

        // 6. Dynamic System Settings (Remote App Configuration Control)
        SystemSetting::set('site_name', 'OpTerm Enterprise');
        SystemSetting::set('site_tagline', 'The Modern SSH Client & Enterprise Infrastructure Workspace');
        SystemSetting::set('contact_email', 'support@bezn.me');
        SystemSetting::set('contact_phone', '+62 812-3456-7890');
        SystemSetting::set('complaint_url', 'https://forms.beznproject.com/complaint');
        SystemSetting::set('office_address', 'Bezn Technologies Research Lab, Surabaya & Gresik, Jawa Timur, Indonesia');
        SystemSetting::set('app_version', '1.0.1');
        SystemSetting::set('release_date', 'November 2026');
        SystemSetting::set('terms_of_service', "OpTerm Enterprise Terms of Service (v1.0.1)\n\n1. Kepatuhan & Lisensi: OpTerm dilisensikan oleh Bezn Technologies untuk keperluan manajemen infrastruktur server institusi dan personal.\n2. Keamanan Kredensial: Seluruh kredensial diamankan dengan enkripsi ganda (Zero-Knowledge End-to-End). Kunci enkripsi privat tidak pernah disimpan tanpa enkripsi di server cloud.\n3. Akses Tim & RBAC: Pengelola tim bertanggung jawab penuh atas hak akses server yang didelegasikan kepada anggota tim.\n4. Kepatuhan Medis & Regulasi: OpTerm mematuhi standar UU Perlindungan Data Pribadi (UU PDP No. 27/2022) dan ISO 27001.");
        SystemSetting::set('privacy_policy', "OpTerm Zero-Telemetry Privacy Policy (v1.0.1)\n\n1. Zero Data Collection: OpTerm tidak mengumpulkan log keystroke terminal, riwayat perintah shell, atau isi transmisi data SSH pengguna.\n2. Server Metadata: Metadata server yang disinkronkan hanya mencakup nama host, IP, dan port yang terenkripsi secara kriptografis.\n3. BEZN ID SSO: Informasi akun SSO hanya digunakan untuk verifikasi identitas dan otorisasi keanggotaan tim.");
    }
}
