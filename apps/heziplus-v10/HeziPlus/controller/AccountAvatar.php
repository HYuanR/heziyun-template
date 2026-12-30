<?php

namespace template\HeziPlus\controller;

final class AccountAvatar
{
    private const AVATARS = [
        '01-husky-love', '02-husky-devil', '03-husky-goofy', '04-husky-good', '05-husky-bad',
        '06-husky-grin', '07-husky-kiss', '08-husky-sick', '09-husky-nerd', '10-husky-sleep',
        '11-husky-faint', '12-husky-gamer', '13-husky-bored', '14-husky-facepalm', '15-husky-dizzy',
    ];

    public function show()
    {
        // The account endpoint uses the signed-in ID even when it belongs to a sub-account.
        $clientId = get_client_id(false);
        $headers = ['Cache-Control' => 'private, no-store', 'Vary' => 'Authorization, Cookie'];
        if ($clientId <= 0) {
            return json(['status' => 401, 'msg' => lang('login_unauthorized')], 401, $headers);
        }

        // Match the previous unsigned 32-bit FNV-1a assignment, including on 32-bit PHP.
        $hash = hexdec(hash('fnv1a32', (string) $clientId));
        $id = self::AVATARS[(int) fmod($hash, count(self::AVATARS))];
        $source = require __DIR__ . '/avatars/' . $id . '.php';
        $animation = json_decode($source, false, 512, JSON_THROW_ON_ERROR);
        return json(['status' => 200, 'data' => ['id' => $id, 'animation' => $animation]], 200, $headers);
    }
}
