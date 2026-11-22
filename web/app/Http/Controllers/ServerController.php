<?php

namespace App\Http\Controllers;

use App\Models\Server;
use App\Models\Team;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ServerController extends Controller
{
    public function store(Request $request)
    {
        $user = Auth::user();

        $request->validate([
            'name' => 'required|string|max:255',
            'host' => 'required|string|max:255',
            'port' => 'required|integer|min:1|max:65535',
            'username' => 'required|string|max:255',
            'team_id' => 'nullable|exists:teams,id',
            'auth_type' => 'required|in:password,key',
            'credential' => 'required|string',
            'tags' => 'nullable|string',
            'notes' => 'nullable|string',
        ]);

        $teamId = $request->team_id;
        $isTeam = false;

        if ($teamId) {
            $team = Team::findOrFail($teamId);
            $membership = $team->members()->where('user_id', $user->id)->first();
            if ((!$membership || $membership->pivot->role !== 'manager') && !$user->isAdmin()) {
                abort(403, 'Hanya Manager tim yang diizinkan menambah server ke tim.');
            }
            $isTeam = true;
        }

        $payload = json_encode([
            'auth_type' => $request->auth_type,
            'credential' => $request->credential,
            'tags' => array_filter(array_map('trim', explode(',', $request->tags ?? ''))),
            'notes' => $request->notes ?? '',
        ]);

        // Model automatically applies Double-Layer Encryption on encrypted_payload
        Server::create([
            'team_id' => $teamId,
            'user_id' => $user->id,
            'name' => $request->name,
            'host' => $request->host,
            'port' => $request->port,
            'username' => $request->username,
            'encrypted_payload' => $payload,
            'is_team' => $isTeam,
        ]);

        return back()->with('success', 'Server berhasil disimpan dengan enkripsi ganda.');
    }

    public function destroy($id)
    {
        $user = Auth::user();
        $server = Server::findOrFail($id);

        if ($server->team_id) {
            $membership = $server->team->members()->where('user_id', $user->id)->first();
            if ((!$membership || $membership->pivot->role !== 'manager') && !$user->isAdmin()) {
                abort(403, 'Hanya Manager tim yang dapat menghapus server tim.');
            }
        } else {
            if ($server->user_id !== $user->id && !$user->isAdmin()) {
                abort(403, 'Akses Ditolak.');
            }
        }

        $server->delete();

        return back()->with('success', 'Server berhasil dihapus dari inventaris.');
    }

    /**
     * Transfer Server between Personal & Team or between Team A and Team C
     */
    public function transfer(Request $request, $id)
    {
        $user = Auth::user();
        $server = Server::findOrFail($id);

        $request->validate([
            'target_type' => 'required|in:personal,team',
            'target_team_id' => 'required_if:target_type,team|nullable|exists:teams,id',
        ]);

        // Check permission on source
        if ($server->team_id) {
            $membership = $server->team->members()->where('user_id', $user->id)->first();
            if ((!$membership || $membership->pivot->role !== 'manager') && !$user->isAdmin()) {
                abort(403, 'Hanya Manager tim asal yang dapat memindahkan server ini.');
            }
        } else {
            if ($server->user_id !== $user->id && !$user->isAdmin()) {
                abort(403, 'Anda bukan pemilik server ini.');
            }
        }

        // Check permission on destination
        if ($request->target_type === 'team') {
            $targetTeam = Team::findOrFail($request->target_team_id);
            $targetMembership = $targetTeam->members()->where('user_id', $user->id)->first();
            if ((!$targetMembership || $targetMembership->pivot->role !== 'manager') && !$user->isAdmin()) {
                abort(403, 'Anda harus menjadi Manager di tim tujuan untuk menerima transfer server.');
            }

            $server->team_id = $targetTeam->id;
            $server->is_team = true;
        } else {
            // Transfer to personal
            $server->team_id = null;
            $server->is_team = false;
            $server->user_id = $user->id;
        }

        $server->save();

        return back()->with('success', 'Server berhasil ditransfer dengan aman.');
    }
}
