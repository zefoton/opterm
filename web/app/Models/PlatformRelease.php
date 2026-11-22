<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlatformRelease extends Model
{
    protected $fillable = [
        'platform',
        'display_name',
        'version',
        'file_url',
        'sha256',
        'changelog',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }
}
