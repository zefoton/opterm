<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;

class Server extends Model
{
    protected $fillable = [
        'team_id',
        'user_id',
        'name',
        'host',
        'port',
        'username',
        'encrypted_payload',
        'is_team',
    ];

    protected function casts(): array
    {
        return [
            'is_team' => 'boolean',
            'port' => 'integer',
        ];
    }

    /**
     * Store double encrypted payload (Laravel App Key encryption over client encrypted ciphertext)
     */
    public function setEncryptedPayloadAttribute(string $value): void
    {
        // Double-layer encryption
        $this->attributes['encrypted_payload'] = Crypt::encryptString($value);
    }

    /**
     * Retrieve double decrypted payload (returns the client-encrypted ciphertext)
     */
    public function getEncryptedPayloadAttribute(?string $value): ?string
    {
        if (empty($value)) return null;
        try {
            return Crypt::decryptString($value);
        } catch (\Exception) {
            return $value; // Fallback if already plaintext or legacy
        }
    }

    public function team()
    {
        return $this->belongsTo(Team::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
