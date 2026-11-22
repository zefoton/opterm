<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function showLogin(Request $request)
    {
        $clientCallback = $request->query('client_callback');
        return view('auth.login', compact('clientCallback'));
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return back()->withErrors([
                'email' => 'Akun belum terdaftar di sistem BEZN ID. Silakan buat akun baru terlebih dahulu.',
            ])->withInput();
        }

        if (!Hash::check($request->password, $user->password)) {
            return back()->withErrors([
                'password' => 'Kata sandi tidak sesuai. Periksa kembali kredensial BEZN ID Anda.',
            ])->withInput();
        }

        // Generate or ensure API token exists for SSO
        if (!$user->api_token) {
            $user->api_token = Str::random(60);
            $user->save();
        }

        Auth::login($user, true);

        // Check if this was initiated by OpTerm Desktop Client Deep-Link
        $clientCallback = $request->input('client_callback');
        if (!empty($clientCallback)) {
            $callbackUrl = $clientCallback . (str_contains($clientCallback, '?') ? '&' : '?') . http_build_query([
                'token' => $user->api_token,
                'user' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'bezn_id' => $user->bezn_id ?? 'BEZN-USER',
            ]);

            return redirect()->away($callbackUrl);
        }

        return redirect()->intended(route('dashboard'));
    }

    public function showRegister(Request $request)
    {
        $clientCallback = $request->query('client_callback');
        return view('auth.register', compact('clientCallback'));
    }

    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'bezn_id' => 'BEZN-USR-' . strtoupper(Str::random(6)),
            'role' => 'user',
            'api_token' => Str::random(60),
        ]);

        Auth::login($user);

        $clientCallback = $request->input('client_callback');
        if (!empty($clientCallback)) {
            $callbackUrl = $clientCallback . (str_contains($clientCallback, '?') ? '&' : '?') . http_build_query([
                'token' => $user->api_token,
                'user' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'bezn_id' => $user->bezn_id,
            ]);

            return redirect()->away($callbackUrl);
        }

        return redirect()->route('dashboard');
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('home');
    }
}
