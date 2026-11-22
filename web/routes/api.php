<?php

use App\Http\Controllers\ApiController;
use Illuminate\Support\Facades\Route;

// Dynamic App Configuration (Version 1.0.1, ToS, System Status)
Route::get('/app-config', [ApiController::class, 'appConfig']);

// Dynamic Platform Release API: /api/{platform}
// Returns 200 JSON if platform is active, 404/503 if disabled via Admin Toggle Switch
Route::get('/{platform}', [ApiController::class, 'platformRelease'])->where('platform', 'desktop|mobile|linux-deb|linux-appimage|macos|ios');

// Client Vault Synchronization & Teams
Route::get('/teams', [ApiController::class, 'userTeams']);
Route::get('/sync/pull', [ApiController::class, 'userTeams']);
Route::post('/sync/push', [ApiController::class, 'syncPush']);
