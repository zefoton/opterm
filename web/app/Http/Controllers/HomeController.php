<?php

namespace App\Http\Controllers;

use App\Models\PlatformRelease;
use App\Models\SystemSetting;
use Illuminate\Http\Request;

class HomeController extends Controller
{
    public function index()
    {
        $releases = PlatformRelease::where('is_active', true)->get();
        $appVersion = SystemSetting::get('app_version', '1.0.1');

        return view('home', compact('releases', 'appVersion'));
    }

    public function downloads()
    {
        $releases = PlatformRelease::where('is_active', true)->get();
        $appVersion = SystemSetting::get('app_version', '1.0.1');

        return view('downloads', compact('releases', 'appVersion'));
    }

    public function tos()
    {
        $tos = SystemSetting::get('terms_of_service');
        $appVersion = SystemSetting::get('app_version', '1.0.1');

        return view('tos', compact('tos', 'appVersion'));
    }

    public function privacy()
    {
        $privacy = SystemSetting::get('privacy_policy');
        $appVersion = SystemSetting::get('app_version', '1.0.1');

        return view('privacy', compact('privacy', 'appVersion'));
    }
}
