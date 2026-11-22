<?php

namespace App\Http\Controllers;

use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\User;
use App\Models\Server;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class TeamController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $teams = $user->teams()->with(['owner', 'members', 'servers'])->get();

        return view('teams.index', compact('teams'));
    }

    public function create()
    {
        return view('teams.create');
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
        ]);

        $user = Auth::user();
        $slug = Str::slug($request->name) . '-' . strtolower(Str::random(5));

        $team = Team::create([
            'name' => $request->name,
            'slug' => $slug,
            'description' => $request->description,
            'owner_id' => $user->id,
        ]);

        // Attach creator as Manager
        $team->members()->attach($user->id, ['role' => 'manager']);

        return redirect()->route('teams.show', $team->id)->with('success', 'Tim baru berhasil dibuat.');
    }

    public function show($id)
    {
        $user = Auth::user();
        $team = Team::with(['owner', 'members', 'servers', 'invitations'])->findOrFail($id);

        // Security Check: Verify user belongs to this team
        $membership = $team->members()->where('user_id', $user->id)->first();
        if (!$membership && !$user->isAdmin()) {
            abort(403, 'Akses Ditolak: Anda bukan anggota tim ini (Isolasi Multi-Tenant Enforced).');
        }

        $userRole = $membership ? $membership->pivot->role : ($user->isAdmin() ? 'manager' : 'member');
        $isManager = ($userRole === 'manager' || $team->owner_id === $user->id || $user->isAdmin());

        // Get other teams where user is manager for Server Transfer options
        $transferableTeams = $user->teams()
            ->wherePivot('role', 'manager')
            ->where('teams.id', '!=', $team->id)
            ->get();

        return view('teams.show', compact('team', 'userRole', 'isManager', 'transferableTeams'));
    }

    public function invite(Request $request, $id)
    {
        $user = Auth::user();
        $team = Team::findOrFail($id);

        $membership = $team->members()->where('user_id', $user->id)->first();
        if ((!$membership || $membership->pivot->role !== 'manager') && !$user->isAdmin()) {
            abort(403, 'Hanya Manager tim yang dapat mengundang anggota baru.');
        }

        $request->validate([
            'email' => 'required|email',
            'role' => 'required|in:manager,member',
        ]);

        // Check if already a member
        $existingMember = $team->members()->where('email', $request->email)->first();
        if ($existingMember) {
            return back()->withErrors(['email' => 'Pengguna dengan email ini sudah menjadi anggota tim.']);
        }

        $token = Str::random(40);
        TeamInvitation::create([
            'team_id' => $team->id,
            'email' => $request->email,
            'role' => $request->role,
            'token' => $token,
        ]);

        return back()->with('success', "Undangan untuk {$request->email} berhasil dibuat (Token: {$token}).");
    }

    public function updateMemberRole(Request $request, $teamId, $userId)
    {
        $currentUser = Auth::user();
        $team = Team::findOrFail($teamId);

        $membership = $team->members()->where('user_id', $currentUser->id)->first();
        if ((!$membership || $membership->pivot->role !== 'manager') && !$currentUser->isAdmin()) {
            abort(403, 'Hanya Manager yang dapat mengubah wewenang peran.');
        }

        if ($team->owner_id == $userId) {
            return back()->withErrors(['error' => 'Peran Pemilik Tim (Owner) tidak dapat diubah.']);
        }

        $request->validate([
            'role' => 'required|in:manager,member',
        ]);

        $team->members()->updateExistingPivot($userId, ['role' => $request->role]);

        return back()->with('success', 'Wewenang anggota tim berhasil diperbarui.');
    }

    public function removeMember($teamId, $userId)
    {
        $currentUser = Auth::user();
        $team = Team::findOrFail($teamId);

        $membership = $team->members()->where('user_id', $currentUser->id)->first();
        if ((!$membership || $membership->pivot->role !== 'manager') && !$currentUser->isAdmin()) {
            abort(403, 'Hanya Manager yang dapat mengeluarkan anggota.');
        }

        if ($team->owner_id == $userId) {
            return back()->withErrors(['error' => 'Pemilik Tim (Owner) tidak dapat dikeluarkan.']);
        }

        $team->members()->detach($userId);

        return back()->with('success', 'Anggota berhasil dikeluarkan dari tim.');
    }

    public function acceptInvitation($token)
    {
        $invitation = TeamInvitation::where('token', $token)->whereNull('accepted_at')->firstOrFail();
        $user = Auth::user();

        if ($user->email !== $invitation->email) {
            return redirect()->route('dashboard')->withErrors([
                'error' => "Undangan ini ditujukan untuk email {$invitation->email}. Anda sedang login sebagai {$user->email}."
            ]);
        }

        $invitation->team->members()->syncWithoutDetaching([
            $user->id => ['role' => $invitation->role]
        ]);

        $invitation->accepted_at = now();
        $invitation->save();

        return redirect()->route('teams.show', $invitation->team_id)->with('success', 'Selamat bergabung dengan tim ' . $invitation->team->name . '!');
    }
}
