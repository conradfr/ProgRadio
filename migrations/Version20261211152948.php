<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261211152948 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $prefix = 'ici_musique';
        $name = 'ICI Musique';
        $radioId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM radio');
        $subRadioId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM sub_radio');
        $timezone = 'America/Montreal';
        $country = 'CA';
        $language = 'french';
        $website = 'https://ici.radio-canada.ca/ohdio/musique';
//        $streamSongId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM stream_song');
        $streamSongId = null;

        $radios = [
            [
                'code_name' => $prefix,
                'name' => $name,
                'category' => 1,
                'collection' => 12,
                'share' => 0,
                'country' => $country,
                'timezone' => $timezone
            ],
        ];

        // one per regional stream, scraped with the regionId (in comment) of the regions select of
        // https://ici.radio-canada.ca/ohdio/musique/horaire. The schedules are the same by groups: Est (Montréal ... Toronto, Manitoba),
        // Alberta and Saskatchewan (1h later), Colombie-Britannique and Grand Nord (2h later), Atlantique (Nouveau-Brunswick, other nights).
        // Abitibi-Témiscamingue, Windsor, Nouvelle-Écosse, Île-du-Prince-Édouard and Terre-Neuve-et-Labrador have no known stream
        $subRadios = [
            [
                'code_name' => 'montreal', // 8
                'name' => $name . ' Montréal',
                'main' => 'true',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006979/M-7QMTL0_MTL/master.m3u8',
                'id' => '59b72946-7ab1-4e5b-b3f2-51ccf3fcb65a',
            ],
            [
                'code_name' => 'alberta', // 13
                'name' => $name . ' Alberta',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006999/M-7AEDM0_EDM/master.m3u8',
                'id' => '31166db1-8f6b-4bc6-9e2c-3ab0c3a6686f',
            ],
            [
                'code_name' => 'bassaintlaurent', // 20 (the stream of 21 and 22 too)
                'name' => $name . ' Bas-Saint-Laurent, Côte-Nord et Gaspésie',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006987/M-7QRIM0_RIM/master.m3u8',
                'id' => '087daaf7-e51e-43ab-b305-9bb76627a801',
            ],
            [
                'code_name' => 'colombiebritannique', // 14 (and 29)
                'name' => $name . ' Colombie-Britannique et Grand Nord',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006996/M-7BVAN0_VAN/master.m3u8',
                'id' => '282df649-4206-11ea-a95e-52543be04c81',
            ],
            [
                'code_name' => 'estrie', // 4
                'name' => $name . ' Estrie',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006989/M-7QSHE0_SHE/master.m3u8',
                'id' => 'f2f48ab9-1839-4247-b3e2-fc015873f525',
            ],
            [
                'code_name' => 'manitoba', // 15
                'name' => $name . ' Manitoba',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006998/M-7MWIN0_WIN/master.m3u8',
                'id' => 'f0d98ae1-84eb-46ff-802e-e9a1b3f83560',
            ],
            [
                'code_name' => 'mauricie', // 7
                'name' => $name . ' Mauricie–Centre-du-Québec',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006992/M-7QTRV0_TRV/master.m3u8',
                'id' => '786772c9-c7da-424b-9a79-5356960537af',
            ],
            [
                'code_name' => 'nordontario', // 26
                'name' => $name . ' Nord de l’Ontario',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006990/M-7OSUB0_SUB/master.m3u8',
                'id' => '29549d98-400b-4b28-854f-f9b40ee141e2',
            ],
            [
                'code_name' => 'nouveaubrunswick', // 24
                'name' => $name . ' Nouveau-Brunswick',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006980/M-7EMCT0_MCT/master.m3u8',
                'id' => '8ad3d395-c05f-45af-b79a-d887c0bdffa7',
            ],
            [
                'code_name' => 'ottawagatineau', // 12
                'name' => $name . ' Ottawa–Gatineau',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006986/M-7OOTT0_OTT/master.m3u8',
                'id' => '14a3e997-0ea9-46df-ac60-208424616756',
            ],
            [
                'code_name' => 'quebec', // 9
                'name' => $name . ' Québec',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006650/M-7QQUE0_QUE/master.m3u8',
                'id' => 'b7aefb22-0ab1-403d-950e-237773113269',
            ],
            [
                'code_name' => 'saguenay', // 10
                'name' => $name . ' Saguenay–Lac-Saint-Jean',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006988/M-7QSAG0_SAG/master.m3u8',
                'id' => '403637a6-9680-46e5-870c-3d4d13c5cf58',
            ],
            [
                'code_name' => 'saskatchewan', // 16
                'name' => $name . ' Saskatchewan',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2022748/M-7SREG0_REG/master.m3u8',
                'id' => 'd770ed04-88a1-4ef5-9198-018e2035a9bc',
            ],
            [
                'code_name' => 'toronto', // 27 (no hls stream known, the CJBC-FM one)
                'name' => $name . ' Toronto',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://playerservices.streamtheworld.com/api/livestream-redirect/CJBCFM_SRC.mp3',
                'id' => '0b049bd5-46cf-42b2-943e-773cc9393fb7',
            ],
        ];

        for ($i = 0; $i < count($radios); $i++) {
            $this->connection->executeQuery(
                'INSERT INTO radio (id, category_id, code_name, name, country_code, timezone, share, collection_id, website) VALUES ('
                . ($i + $radioId) . ',' . $radios[$i]['category'] . ",'" . $radios[$i]['code_name'] . "','" . $radios[$i]['name'] . "','" . $radios[$i]['country'] . "','" . $radios[$i]['timezone'] . "'," . $radios[$i]['share'] . "," . $radios[$i]['collection'] . ",'" . $website . "');"
            );

            $this->connection->executeStatement(
                'INSERT INTO api_key_radio (api_key_id, radio_id) VALUES (?, ?) ON CONFLICT DO NOTHING',
                [(string) $_SERVER['DEFAULT_RADIO_API_KEY'], ($i + $radioId)]);
            $this->connection->executeStatement(
                'INSERT INTO api_user_radio (api_user_id, radio_id) VALUES (?, ?) ON CONFLICT DO NOTHING',
                [(int) $_SERVER['DEFAULT_RADIO_API_USER'], ($i + $radioId)]
            );
        }

        // song
        if ($streamSongId) {
            $this->connection->executeQuery(
                'INSERT INTO stream_song (id, code_name, enabled) VALUES (' . $streamSongId . ",'" . $prefix . "', true);"
            );
        }

        $mainSubRadios = array_values(array_filter($subRadios, fn($subRadio) => $subRadio['sub_radio'] === true));
        $otherSubRadios = array_values(array_filter($subRadios, fn($subRadio) => $subRadio['sub_radio'] === false));

        for ($i = 0; $i < count($mainSubRadios); $i++) {
            $this->connection->executeQuery(
                'INSERT INTO sub_radio (id, radio_id, code_name, name, main, enabled) VALUES ('
                . ($i + $subRadioId) . ',' . $mainSubRadios[$i]['radio_id'] . ",'" . $prefix . '_' . $mainSubRadios[$i]['code_name'] . "','" . $mainSubRadios[$i]['name'] . "'," . $mainSubRadios[$i]['main'] . ',true);'
            );

            if (!empty($mainSubRadios[$i]['id'])) {
                $this->connection->executeQuery(
                    "UPDATE stream SET name = '"  . $mainSubRadios[$i]['name'] . "', stream_url = '" . $mainSubRadios[$i]['url'] . "', internal_use_img = false, radio_id = " . $radioId . ", is_main_radio = " . $mainSubRadios[$i]['main'] . ", is_sub_radio = TRUE, sub_radio_id = " . ($i + $subRadioId) . ", radio_stream_code_name = '" . $prefix . '_' . $mainSubRadios[$i]['code_name'] ."', own_logo = " . ($mainSubRadios[$i]['main'] ? 'FALSE' : 'TRUE') . ", stream_song_id = " . ($streamSongId ?? 'NULL') . ", stream_song_code_name = "  . ($streamSongId ? "'" . $mainSubRadios[$i]['code_name'] . "'" : 'NULL') . ", website = '" . $website . "' WHERE id = '" . $mainSubRadios[$i]['id'] . "';"
                );
            } else {
                $streamId = \Symfony\Component\Uid\Uuid::v4()->toRfc4122();

                $this->connection->executeQuery(
                    "INSERT INTO stream (id, name, country_code, language, own_logo, stream_url, original_stream_url, internal_use_img, radio_id, is_main_radio, is_sub_radio, sub_radio_id, radio_stream_code_name, stream_song_id, stream_song_code_name, website) VALUES ('"
                    . $streamId . "','" . $mainSubRadios[$i]['name'] . "','" . $country . "','" . $language . "',FALSE,'" . $mainSubRadios[$i]['url'] . "','" . $mainSubRadios[$i]['url'] . "', false, " . $radioId . ',' . $mainSubRadios[$i]['main'] . ", TRUE, " . ($i + $subRadioId) . ", '" . $prefix . '_' . $mainSubRadios[$i]['code_name'] . "'," . ($streamSongId ?? 'NULL') . "," . ($streamSongId ? "'" . $mainSubRadios[$i]['code_name'] . "'" : 'NULL') . ", '" . $website . "');"
                );
            }
        }

        for ($i = 0; $i < count($otherSubRadios); $i++) {
            if (!empty($otherSubRadios[$i]['id'])) {
                $this->connection->executeQuery(
                    "UPDATE stream SET name = '"  . $otherSubRadios[$i]['name'] . "', stream_url = '" . $otherSubRadios[$i]['url'] . "', internal_use_img = false, radio_id = " . $radioId . ", is_main_radio = " . $otherSubRadios[$i]['main'] . ", is_sub_radio = FALSE, sub_radio_id = NULL, radio_stream_code_name = '" . $prefix . '_' . $otherSubRadios[$i]['code_name'] ."', own_logo = TRUE, stream_song_id = " . ($streamSongId ?? 'NULL') . ", stream_song_code_name = "  . ($streamSongId ? "'" . $otherSubRadios[$i]['code_name'] . "'" : 'NULL') . " WHERE id = '" . $otherSubRadios[$i]['id'] . "';"
                );
            } else {
                $streamId = \Symfony\Component\Uid\Uuid::v4()->toRfc4122();

                $this->connection->executeQuery(
                    "INSERT INTO stream (id, name, country_code, language, own_logo, stream_url, original_stream_url, internal_use_img, radio_id, is_main_radio, is_sub_radio, sub_radio_id, radio_stream_code_name, stream_song_id, stream_song_code_name) VALUES ('"
                    . $streamId . "','" . $otherSubRadios[$i]['name'] . "','" . $country . "','" . $language . "',TRUE,'" . $otherSubRadios[$i]['url'] . "','" . $otherSubRadios[$i]['url'] . "', false, " . $radioId . ',' . $otherSubRadios[$i]['main'] . ", FALSE, null, '" . $prefix . '_' . $otherSubRadios[$i]['code_name'] . "'," . ($streamSongId ?? 'NULL') . "," . ($streamSongId ? "'" . $otherSubRadios[$i]['code_name'] . "'" : 'NULL') . ");"
                );
            }
        }

        // the other streams of the same station (call sign) or feed redirect to the ones used above.
        // redirect_to is followed in one hop: the ones already redirected (many to the ICI Musique Classique one) are pointed again
        $duplicates = [
            // Montréal (main)
            '59b72946-7ab1-4e5b-b3f2-51ccf3fcb65a' => [
                '507160da-e72b-4c1d-b57d-33e65bf060a3', // Ici Musique (CBFX-FM)
                'c55bb855-66d9-43cf-b8da-65d9abb5f8cd', // CBFX-FM
                'd9d99682-de73-4ad9-a80b-4638d8f73d47', // CBFX-FM
                'e00b7f7a-3f13-4920-b91f-3aca6edfb3f9', // CBFX-FM-3
                'e2b60edd-b55a-4f31-b9a7-bd494d7c9b4f', // CBFX-FM-3
                '74d35846-0040-4c14-b147-282ded642d2d', // CBFX-FM-5
                'c08c1f61-2d51-4230-87ae-da3ed88d5124', // CBFX-FM-5
                '80c548fe-9690-4253-803a-42410585cdaa', // CBFX-FM-6
                'e9ce0e69-71c3-4e11-8bff-11f291ab04dd', // CBFX-FM-6
                'fe712bce-c38e-47f1-bd30-88a87af85fc9', // Abitibi-Témiscamingue - CBFX-FM-4 (the Montréal feed)
                '63f9c810-d253-4c1d-80d3-a2fa64d088b9', // Abitibi-Témiscamingue - CBFX-FM-4 (the Montréal feed)
                '29970456-ab20-49aa-86fe-63c6d3f3f80c', // Ici Musique, Québec (the Montréal stream)
            ],
            // Alberta
            '31166db1-8f6b-4bc6-9e2c-3ab0c3a6686f' => [
                'f205439c-5a27-4e95-ae9f-bba7ac569439', // Calgary - 89.7 FM, Edmonton - 101.1 FM (CBCX-FM)
                '2f8ca3f2-76f2-4424-bd73-da30527a31ae', // CBCX-FM
                'b7c6f079-a4d2-4225-94c9-915a9cb8d0ed', // CBCX-FM
                'f37ccd8b-d528-45f9-b60f-89ec794ce691', // CBCX-FM-1
                'f4188db4-1d40-403d-9fc9-a0f427496b36', // CBCX-FM-1
            ],
            // Bas-Saint-Laurent, Côte-Nord et Gaspésie
            '087daaf7-e51e-43ab-b305-9bb76627a801' => [
                '4154540f-643d-4188-9ba9-39cd4b734e3e', // Radio Canada Ici Musique - Bas-Saint-Laurent, Côte-Nord, Gaspésie
                'ff0050ea-a4a7-489a-9697-36b209007a68', // Rimouski - CBRX-FM
                '9f1fa2f3-211f-4b94-a9dc-af35689bff5d', // Rimouski - CBRX-FM
                '130cbf5a-73db-4ace-b178-f09be4d60a4a', // Est du Québec - CBRX-FM-2
                '586888a3-d1ca-4001-9e02-414f2a2a505c', // Est du Québec - CBRX-FM-2
            ],
            // Colombie-Britannique et Grand Nord
            '282df649-4206-11ea-a95e-52543be04c81' => [
                '0fc0643c-86b8-42b5-89b6-ea74d9f4a5d4', // Radio Canada Ici Musique (Colombie-Britannique-Yukon, Grand Nord)
                '1a7049f8-9850-4876-b8a5-d8c3babd5a94', // CBUX-FM
                '02ed385a-d5e1-4f39-9353-c5a410da5093', // CBUX-FM
                '54076ed5-6ab2-4387-a320-e6a97e4039cf', // CBUX-FM-1
                '0fd7d057-6f77-4a26-854d-795f59b46769', // CBUX-FM-1
            ],
            // Estrie
            'f2f48ab9-1839-4247-b3e2-fc015873f525' => [
                '92eb45fb-f40c-4faa-8c72-4cb6dbb01dd9', // CBFX-FM-2
                '412163c3-41ef-4431-b5de-cd80ba7347d0', // CBFX-FM-2
            ],
            // Manitoba
            'f0d98ae1-84eb-46ff-802e-e9a1b3f83560' => [
                '7f7fe21c-0e24-4ae8-ad74-8fac423dc2a3', // Winnipeg - CKSB-FM
                'c93bb66d-e7b7-4ee6-9017-cbbffb186591', // Winnipeg - CKSB-FM
                'c8e98231-6c00-4e0a-9b29-104d980abf48', // CKSB-FM-1
                '75132f1f-2612-4a58-b499-f7c669493e4c', // CKSB-FM-1
                '1bb4477e-9ef6-417d-bf89-349fc4bf7fbe', // "Saskatchewan" - CKSB-FM-2 (the Winnipeg feed)
                '12411949-8e91-4f6c-8eec-8fd509a47fb4', // "Saskatchewan" - CKSB-FM-2 (the Winnipeg feed)
            ],
            // Mauricie–Centre-du-Québec
            '786772c9-c7da-424b-9a79-5356960537af' => [
                '3a55032b-ff3e-49ae-98f9-76125c1fad3f', // Trois-Rivières - CBFX-FM-1
                'd1ec4600-6996-4012-b471-4cf8ad9482c1', // Trois-Rivières - CBFX-FM-1
            ],
            // Nord de l’Ontario
            '29549d98-400b-4b28-854f-f9b40ee141e2' => [
                '54ddc669-5fcc-48e2-8c79-d1b323c5b4e6', // Sudbury - CBBX-FM
                'd427d744-d768-4297-a5a7-0276090111d3', // Sudbury - CBBX-FM
            ],
            // Nouveau-Brunswick (and the Nouvelle-Écosse ones, same Atlantique schedule)
            '8ad3d395-c05f-45af-b79a-d887c0bdffa7' => [
                'cfb7a110-2030-443b-a1c7-9a9a8e8440a6', // Moncton - CBAL-FM
                '719858e6-b80c-4df7-ada4-f916c7313566', // Moncton - CBAL-FM
                'f511f870-3f0c-4a73-8e12-aa03ca1b7e73', // CBAL-FM-4
                '681f3146-eafa-402c-b8d4-d6ae58ed51c1', // CBAL-FM-4
                '35b9e15e-12b1-43a5-9508-ffc348e96b51', // CBAX-FM-2 (the Moncton feed)
                '7bbd4067-aee1-4f09-a2ba-721f0de39bd1', // CBAX-FM-2 (Halifax, the url was the Montréal one)
                '411e9e0a-f2a6-4776-a169-2d853950a729', // Nouvelle-Écosse - CBAX-FM (Halifax, the url was the Montréal one)
                '60f92b0e-eeb8-47e9-8999-a74f8508321e', // Nouvelle-Écosse - CBAX-FM (Halifax, the url was the Montréal one)
            ],
            // Ottawa–Gatineau
            '14a3e997-0ea9-46df-ac60-208424616756' => [
                '530df49b-e845-41d9-beb6-654a0d7efe50', // Radio Canada Ici Musique - Ottawa, ON
                '3e060865-bce1-4f1f-8758-81cdebbfdd87', // CBOX-FM
                'f1e37e42-79d6-4c6c-9008-ff75bc833f56', // CBOX-FM
            ],
            // Québec
            'b7aefb22-0ab1-403d-950e-237773113269' => [
                'ed07002f-8fcd-476f-b722-b234efb1b336', // CBVX-FM
                '56dd8453-627f-4bd0-966a-321b3a53ec66', // CBVX-FM
                '06d3a286-e818-441f-a868-6a68f38531be', // CBVX-FM-3
                '25a71a8f-07e5-4dad-b163-9c6ea2577920', // CBVX-FM-3
            ],
            // Saguenay–Lac-Saint-Jean
            '403637a6-9680-46e5-870c-3d4d13c5cf58' => [
                '0167d320-398f-4146-a3c3-5fc6bbef146a', // CBJX-FM
                '9b4bcb69-4acd-45e6-9529-9b534ac471aa', // CBJX-FM
            ],
            // Toronto
            '0b049bd5-46cf-42b2-943e-773cc9393fb7' => [
                '10b1f0cd-e1d3-4994-b918-38dbeeb86791', // Toronto - CJBC-FM
                '545cc2bd-7e71-4127-8aa8-5c1339f3b57f', // Windsor - CJBC-FM-1 (the Toronto feed)
                '68c162b0-9ee8-491f-83f7-42f3aa38913b', // Windsor - CJBC-FM-1 (the Toronto feed)
            ],
        ];

        foreach ($duplicates as $targetId => $duplicateIds) {
            $this->connection->executeQuery(
                "UPDATE stream SET redirect_to = '" . $targetId . "' WHERE id IN ('" . implode("','", $duplicateIds) . "');"
            );
        }

        // the favorites lists skip the redirected streams: their favorites move to the target (as in Version20260530071025)
        $redirectedIds = "'" . implode("','", array_merge(...array_values($duplicates))) . "'";

        $this->connection->executeQuery(
            'INSERT INTO users_streams (user_id, stream_id)
            SELECT DISTINCT us.user_id, s.redirect_to FROM users_streams us JOIN stream s ON s.id = us.stream_id
            WHERE us.stream_id IN (' . $redirectedIds . ')
            ON CONFLICT DO NOTHING;'
        );

        $this->connection->executeQuery('DELETE FROM users_streams WHERE stream_id IN (' . $redirectedIds . ');');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs

    }
}
