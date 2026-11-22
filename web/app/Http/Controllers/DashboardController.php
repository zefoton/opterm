<?php

namespace App\Http\Controllers;

use App\Models\Team;
use App\Models\Server;
use App\Models\PlatformRelease;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class DashboardController extends Controller
{
    public function index()
    {
        $user = Auth::user();

        // Get teams user belongs to
        $teams = $user->teams()->with(['owner', 'members'])->get();
        $teamIds = $teams->pluck('id')->toArray();

        // Count servers accessible to user: Personal servers + Team servers
        $personalServersCount = Server::where('user_id', $user->id)->whereNull('team_id')->count();
        $teamServersCount = Server::whereIn('team_id', $teamIds)->count();
        $totalServersCount = $personalServersCount + $teamServersCount;

        // Recent accessible servers
        $recentServers = Server::where(function ($query) use ($user, $teamIds) {
            $query->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->whereNull('team_id');
            })->orWhereIn('team_id', $teamIds);
        })->with('team')->latest()->take(6)->get();

        // Active releases count for Admin
        $activeReleasesCount = PlatformRelease::where('is_active', true)->count();
        $totalReleasesCount = PlatformRelease::count();

        return view('dashboard.index', compact(
            'user',
            'teams',
            'personalServersCount',
            'teamServersCount',
            'totalServersCount',
            'recentServers',
            'activeReleasesCount',
            'totalReleasesCount'
        ));
    }

    public function profile()
    {
        $user = Auth::user();
        return view('dashboard.profile', compact('user'));
    }

    public function updateProfile(Request $request)
    {
        $user = Auth::user();
        $request->validate([
            'name' => 'required|string|max:255',
            'password' => 'nullable|string|min:8|confirmed',
        ]);

        $user->name = $request->name;
        if ($request->filled('password')) {
            $user->password = bcrypt($request->password);
        }
        $user->save();

        return back()->with('success', 'Profil dan kredensial BEZN ID berhasil diperbarui.');
    }
}
