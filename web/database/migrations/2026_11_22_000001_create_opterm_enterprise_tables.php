<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Add enterprise & SSO columns to users
        Schema::table('users', function (Blueprint $table) {
            $table->string('bezn_id')->nullable()->after('email');
            $table->string('role')->default('user')->after('password'); // admin | user
            $table->string('api_token', 80)->unique()->nullable()->after('role');
        });

        // Teams Table
        Schema::create('teams', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->foreignId('owner_id')->constrained('users')->onDelete('cascade');
            $table->timestamps();
        });

        // Team User Pivot (RBAC: manager / member)
        Schema::create('team_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->constrained('teams')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('role')->default('member'); // manager | member
            $table->timestamps();
            $table->unique(['team_id', 'user_id']);
        });

        // Team Invitations
        Schema::create('team_invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->constrained('teams')->onDelete('cascade');
            $table->string('email');
            $table->string('role')->default('member'); // manager | member
            $table->string('token', 64)->unique();
            $table->timestamp('accepted_at')->nullable();
            $table->timestamps();
        });

        // Enterprise & Personal Servers (Double Encrypted Payloads)
        Schema::create('servers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->nullable()->constrained('teams')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('name');
            $table->string('host');
            $table->integer('port')->default(22);
            $table->string('username')->default('root');
            $table->longText('encrypted_payload'); // Double-encrypted JSON containing credentials/keys/tags
            $table->boolean('is_team')->default(false);
            $table->timestamps();
        });

        // Multi-Platform Release Manager & Dynamic API Toggle
        Schema::create('platform_releases', function (Blueprint $table) {
            $table->id();
            $table->string('platform')->unique(); // desktop, mobile, linux-deb, linux-appimage, macos, ios
            $table->string('display_name');
            $table->string('version')->default('1.0.1');
            $table->string('file_url');
            $table->string('sha256')->nullable();
            $table->text('changelog')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Dynamic System Settings & Remote App Control
        Schema::create('system_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->longText('value')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_settings');
        Schema::dropIfExists('platform_releases');
        Schema::dropIfExists('servers');
        Schema::dropIfExists('team_invitations');
        Schema::dropIfExists('team_user');
        Schema::dropIfExists('teams');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['bezn_id', 'role', 'api_token']);
        });
    }
};
