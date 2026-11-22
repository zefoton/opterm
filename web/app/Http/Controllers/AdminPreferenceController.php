<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AdminPreferenceController extends Controller
{
    private function ensureAdmin()
    {
        if (!Auth::check() || !Auth::user()->isAdmin()) {
            abort(403, 'Akses ditolak: Halaman ini hanya diperuntukkan bagi Administrator Global OpTerm.');
        }
    }

    public function index()
    {
        $this->ensureAdmin();

        $settings = [
            'site_name' => SystemSetting::get('site_name', 'OpTerm Enterprise'),
            'site_tagline' => SystemSetting::get('site_tagline', 'The Modern SSH Client & Enterprise Infrastructure Workspace'),
            'contact_email' => SystemSetting::get('contact_email', 'support@bezn.me'),
            'contact_phone' => SystemSetting::get('contact_phone', '+62 812-3456-7890'),
            'complaint_url' => SystemSetting::get('complaint_url', 'https://forms.beznproject.com/complaint'),
            'office_address' => SystemSetting::get('office_address', 'Bezn Technologies Research Lab, Surabaya & Gresik, Jawa Timur, Indonesia'),
            'app_version' => SystemSetting::get('app_version', '1.0.1'),
            'release_date' => SystemSetting::get('release_date', 'November 2026'),
            'terms_of_service' => SystemSetting::get('terms_of_service', ''),
            'privacy_policy' => SystemSetting::get('privacy_policy', ''),
        ];

        return view('admin.preferences', compact('settings'));
    }

    public function update(Request $request)
    {
        $this->ensureAdmin();

        $validated = $request->validate([
            'site_name' => 'required|string|max:100',
            'site_tagline' => 'nullable|string|max:200',
            'contact_email' => 'required|email|max:100',
            'contact_phone' => 'nullable|string|max:50',
            'complaint_url' => 'required|url|max:255',
            'office_address' => 'nullable|string|max:300',
            'app_version' => 'required|string|max:20',
            'release_date' => 'nullable|string|max:50',
            'terms_of_service' => 'nullable|string',
            'privacy_policy' => 'nullable|string',
        ]);

        foreach ($validated as $key => $value) {
            SystemSetting::set($key, $value);
        }

        return back()->with('success', 'Preferensi situs & parameter global berhasil diperbarui dan disinkronkan ke seluruh klien.');
    }
}
