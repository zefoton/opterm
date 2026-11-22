<?php

namespace App\Http\Controllers;

use App\Models\PlatformRelease;
use App\Models\SystemSetting;
use App\Models\User;
use App\Models\Team;
use App\Models\Server;
use Illuminate\Http\Request;

class ApiController extends Controller
{
    /**
     * Dynamic Platform Release API: /api/{platform}
     * Returns 200 JSON if active, or 404/503 if disabled via Admin Toggle Switch
     */
    public function platformRelease($platform)
    {
        $release = PlatformRelease::where('platform', $platform)->first();

        if (!$release) {
            return response()->json([
                'success' => false,
                'error' => 'Platform not found',
                'requested_platform' => $platform,
            ], 404);
        }

        if (!$release->is_active) {
            return response()->json([
                'success' => false,
                'status' => 'inactive',
                'error' => "Platform '{$release->display_name}' is currently disabled by administrator.",
                'message' => 'Downloads and updates for this platform are temporarily suspended.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'platform' => $release->platform,
            'display_name' => $release->display_name,
            'version' => $release->version,
            'url' => url($release->file_url),
            'sha256' => $release->sha256,
            'changelog' => $release->changelog,
            'updated_at' => $release->updated_at->toIso8601String(),
        ]);
    }

    /**
     * Dynamic Remote Application Configuration API: /api/app-config
     * Allows desktop client to query dynamic version, ToS, and system policies
     */
    public function appConfig(Request $request)
    {
        $appVersion = SystemSetting::get('app_version', '1.0.1');
        $tos = SystemSetting::get('terms_of_service');
        $privacy = SystemSetting::get('privacy_policy');
        $activePlatforms = PlatformRelease::where('is_active', true)->pluck('platform')->toArray();

        return response()->json([
            'success' => true,
            'app_name' => 'OpTerm Enterprise',
            'version' => $appVersion,
            'release_date' => SystemSetting::get('release_date', 'November 2026'),
            'terms_of_service' => $tos,
            'privacy_policy' => $privacy,
            'active_platforms' => $activePlatforms,
            'timestamp' => now()->timestamp,
        ]);
    }

    /**
     * Authenticate via Bearer Token or Query Token
     */
    private function authenticateApiUser(Request $request): ?User
    {
        $token = $request->bearerToken() ?? $request->query('token') ?? $request->input('token');
        if (empty($token)) return null;

        return User::where('api_token', $token)->first();
    }

    /**
     * Get User Teams and Team Servers: /api/teams
     */
    public function userTeams(Request $request)
    {
        $user = $this->authenticateApiUser($request);
        if (!$user) {
            return response()->json(['error' => 'Unauthorized: Invalid or missing auth token.'], 401);
        }

        $teams = $user->teams()->with(['owner', 'members'])->get()->map(function ($team) use ($user) {
            $membership = $team->members->where('id', $user->id)->first();
            $role = $membership ? $membership->pivot->role : 'member';

            $servers = Server::where('team_id', $team->id)->get()->map(function ($server) {
                return [
                    'id' => $server->id,
                    'name' => $server->name,
                    'host' => $server->host,
                    'port' => $server->port,
                    'username' => $server->username,
                    // Returns the client-side ciphertext after unwrapping the Laravel double encryption layer
                    'encrypted_payload' => $server->encrypted_payload,
                    'updated_at' => $server->updated_at->toIso8601String(),
                ];
            });

            return [
                'id' => $team->id,
                'name' => $team->name,
                'slug' => $team->slug,
                'description' => $team->description,
                'role' => $role,
                'is_owner' => $team->owner_id === $user->id,
                'member_count' => $team->members->count(),
                'servers' => $servers,
            ];
        });

        // Personal servers
        $personalServers = Server::where('user_id', $user->id)->whereNull('team_id')->get()->map(function ($server) {
            return [
                'id' => $server->id,
                'name' => $server->name,
                'host' => $server->host,
                'port' => $server->port,
                'username' => $server->username,
                'encrypted_payload' => $server->encrypted_payload,
                'updated_at' => $server->updated_at->toIso8601String(),
            ];
        });

        return response()->json([
            'success' => true,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'bezn_id' => $user->bezn_id,
            ],
            'teams' => $teams,
            'personal_servers' => $personalServers,
        ]);
    }

    /**
     * Cloud Sync Push: /api/sync/push
     * Ingests client-encrypted servers and persists with double-layer encryption
     */
    public function syncPush(Request $request)
    {
        $user = $this->authenticateApiUser($request);
        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $request->validate([
            'servers' => 'required|array',
        ]);

        $saved = 0;
        foreach ($request->servers as $srv) {
            $teamId = $srv['team_id'] ?? null;
            if ($teamId) {
                // Verify user is manager
                $team = Team::find($teamId);
                if (!$team) continue;
                $membership = $team->members()->where('user_id', $user->id)->first();
                if ((!$membership || $membership->pivot->role !== 'manager') && !$user->isAdmin()) {
                    continue; // Skip if not manager
                }
            }

            Server::updateOrCreate(
                [
                    'id' => $srv['id'] ?? null,
                    'user_id' => $user->id,
                ],
                [
                    'name' => $srv['name'] ?? 'Untitled Server',
                    'host' => $srv['host'] ?? '127.0.0.1',
                    'port' => $srv['port'] ?? 22,
                    'username' => $srv['username'] ?? 'root',
                    'team_id' => $teamId,
                    'is_team' => !empty($teamId),
                    // SetEncryptedPayloadAttribute automatically wraps with second-layer AES-256
                    'encrypted_payload' => is_string($srv['encrypted_payload']) ? $srv['encrypted_payload'] : json_encode($srv['encrypted_payload']),
                ]
            );
            $saved++;
        }

        return response()->json([
            'success' => true,
            'saved_count' => $saved,
            'message' => 'Vault records synchronized with double-layer server encryption.',
        ]);
    }
}
