<?php

use App\Http\Controllers\HomeController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\ServerController;
use App\Http\Controllers\AdminReleaseController;
use App\Http\Controllers\DocsController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\AdminPreferenceController;
use Illuminate\Support\Facades\Route;

// Public Pages
Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/downloads', [HomeController::class, 'downloads'])->name('downloads');
Route::get('/download', [HomeController::class, 'downloads']);
Route::get('/docs', [DocsController::class, 'index'])->name('docs.index');
Route::get('/docs/{slug}', [DocsController::class, 'show'])->name('docs.show');
Route::get('/contact', [ContactController::class, 'show'])->name('contact');
Route::post('/contact', [ContactController::class, 'submit'])->name('contact.submit');
Route::get('/tos', [HomeController::class, 'tos'])->name('tos');
Route::get('/privacy', [HomeController::class, 'privacy'])->name('privacy');

// Guest / SSO Authentication Routes
Route::middleware('guest')->group(function () {
    Route::get('/auth/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::get('/auth/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/auth/register', [AuthController::class, 'register']);
});

Route::post('/auth/logout', [AuthController::class, 'logout'])->name('logout')->middleware('auth');

// Protected User Portal Routes
Route::middleware('auth')->group(function () {
    // Dashboard & Profile
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/profile', [DashboardController::class, 'profile'])->name('profile');
    Route::post('/profile', [DashboardController::class, 'updateProfile'])->name('profile.update');

    // Teams & Multi-Tenant Management
    Route::get('/teams', [TeamController::class, 'index'])->name('teams.index');
    Route::get('/teams/create', [TeamController::class, 'create'])->name('teams.create');
    Route::post('/teams', [TeamController::class, 'store'])->name('teams.store');
    Route::get('/teams/{id}', [TeamController::class, 'show'])->name('teams.show');
    Route::post('/teams/{id}/invite', [TeamController::class, 'invite'])->name('teams.invite');
    Route::post('/teams/{id}/members/{user}/role', [TeamController::class, 'updateMemberRole'])->name('teams.member.role');
    Route::post('/teams/{id}/members/{user}/remove', [TeamController::class, 'removeMember'])->name('teams.member.remove');
    Route::get('/invitations/{token}/accept', [TeamController::class, 'acceptInvitation'])->name('invitations.accept');

    // Servers Inventory & Transfers
    Route::post('/servers', [ServerController::class, 'store'])->name('servers.store');
    Route::delete('/servers/{id}', [ServerController::class, 'destroy'])->name('servers.destroy');
    Route::post('/servers/{id}/transfer', [ServerController::class, 'transfer'])->name('servers.transfer');

    // Admin & Multi-Platform Release Manager & Preferences
    Route::get('/admin/releases', [AdminReleaseController::class, 'index'])->name('admin.releases');
    Route::post('/admin/releases/{id}', [AdminReleaseController::class, 'update'])->name('admin.releases.update');
    Route::post('/admin/releases/{id}/toggle', [AdminReleaseController::class, 'toggleStatus'])->name('admin.releases.toggle');
    Route::post('/admin/settings', [AdminReleaseController::class, 'updateSettings'])->name('admin.settings.update');
    Route::get('/admin/preferences', [AdminPreferenceController::class, 'index'])->name('admin.preferences');
    Route::post('/admin/preferences', [AdminPreferenceController::class, 'update'])->name('admin.preferences.update');
});
