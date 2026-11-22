<?php

namespace App\Http\Controllers;

use App\Models\PlatformRelease;
use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AdminReleaseController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        if (!$user->isAdmin()) {
            abort(403, 'Akses Dibatasi: Hanya Administrator Sistem yang dapat mengakses rilis platform.');
        }

        $releases = PlatformRelease::orderBy('id')->get();
        $appVersion = SystemSetting::get('app_version', '1.0.1');
        $tos = SystemSetting::get('terms_of_service');
        $privacy = SystemSetting::get('privacy_policy');

        return view('admin.releases', compact('releases', 'appVersion', 'tos', 'privacy'));
    }

    public function update(Request $request, $id)
    {
        $user = Auth::user();
        if (!$user->isAdmin()) {
            abort(403);
        }

        $release = PlatformRelease::findOrFail($id);

        $request->validate([
            'version' => 'required|string',
            'file_url' => 'required|string',
            'sha256' => 'nullable|string',
            'changelog' => 'nullable|string',
        ]);

        $release->update([
            'version' => $request->version,
            'file_url' => $request->file_url,
            'sha256' => $request->sha256,
            'changelog' => $request->changelog,
        ]);

        return back()->with('success', "Metadata rilis {$release->display_name} berhasil diperbarui.");
    }

    public function toggleStatus($id)
    {
        $user = Auth::user();
        if (!$user->isAdmin()) {
            abort(403);
        }

        $release = PlatformRelease::findOrFail($id);
        $release->is_active = !$release->is_active;
        $release->save();

        $statusStr = $release->is_active ? 'Diaktifkan (Public & API 200 OK)' : 'Dinonaktifkan (Disembunyikan & API 404/503)';
        return back()->with('success', "Status platform {$release->display_name} diubah menjadi: {$statusStr}.");
    }

    public function updateSettings(Request $request)
    {
        $user = Auth::user();
        if (!$user->isAdmin()) {
            abort(403);
        }

        $request->validate([
            'app_version' => 'required|string',
            'terms_of_service' => 'required|string',
            'privacy_policy' => 'required|string',
        ]);

        SystemSetting::set('app_version', $request->app_version);
        SystemSetting::set('terms_of_service', $request->terms_of_service);
        SystemSetting::set('privacy_policy', $request->privacy_policy);

        return back()->with('success', 'Konfigurasi global OpTerm berhasil disinkronkan ke seluruh client desktop.');
    }
}
