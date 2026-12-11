<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261211141434 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $prefix = 'ici_premiere';
        $name = 'ICI Première';
        $radioId = 105;
        $subRadioId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM sub_radio');
        $country = 'CA';
        $language = 'french';
        $website = 'https://ici.radio-canada.ca/ohdio/premiere';
//        $streamSongId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM stream_song');
        $streamSongId = null;

        // regions of the ici.radio-canada.ca/ohdio/premiere/horaire select (regionId of the schedule api in comment).
        // Montréal (8) is the main one, already there (sub_radio 105, renamed below).
        // Grand Nord (29) has the schedule and stream of Colombie-Britannique (14), Terre-Neuve-et-Labrador (19) of Nouvelle-Écosse (25)
        $subRadios = [
            [
                'code_name' => 'abitibitemiscamingue', // 1
                'name' => $name . ' Abitibi-Témiscamingue',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006955/P-2QROU0_ROU/master.m3u8',
                'id' => '7a62124f-4209-4d73-a205-c828f2348eed',
            ],
            [
                'code_name' => 'alberta', // 13
                'name' => $name . ' Alberta',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006949/P-2AEDM0_EDM/master.m3u8',
                'id' => '8c8a75f6-70b0-446c-8450-022c077c7301',
            ],
            [
                'code_name' => 'bassaintlaurent', // 20
                'name' => $name . ' Bas-Saint-Laurent',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006651/P-2QRIM0_RIM/master.m3u8',
                'id' => 'cc7e30a2-4f86-43db-b457-ce45578160fb',
            ],
            [
                'code_name' => 'colombiebritannique', // 14 (and 29)
                'name' => $name . ' Colombie-Britannique et Grand Nord',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006975/P-2BVAN0_VAN/master.m3u8',
                'id' => '591184da-b263-4cd0-843b-3018cdbbafa8',
            ],
            [
                'code_name' => 'cotenord', // 21
                'name' => $name . ' Côte-Nord',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006970/P-2QSEP0_SEP/master.m3u8',
                'id' => 'dfe9000e-0a11-4ec2-91fd-e140177ea4b2',
            ],
            [
                'code_name' => 'estrie', // 4
                'name' => $name . ' Estrie',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006971/P-2QSHE0_SHE/master.m3u8',
                'id' => '142fcb70-82a5-40b5-aad9-6d4ec2b7191d',
            ],
            [
                'code_name' => 'gaspesie', // 22
                'name' => $name . ' Gaspésie–Îles-de-la-Madeleine',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006951/P-2QMAT0_MAT/master.m3u8',
                'id' => '017d2d84-54a6-454c-9fe5-a54f63b28db1',
            ],
            [
                'code_name' => 'ileduprinceedouard', // 23
                'name' => $name . ' Île-du-Prince-Édouard',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006948/P-2EMCT3_CHR/master.m3u8',
                'id' => '52ba7a23-6604-49ef-a192-7185d5cc7e73',
            ],
            [
                'code_name' => 'manitoba', // 15
                'name' => $name . ' Manitoba',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006977/P-2MWIN0_WIN/master.m3u8',
                'id' => 'f68c4beb-72d8-46e6-987f-cedb21406dd9',
            ],
            [
                'code_name' => 'mauricie', // 7
                'name' => $name . ' Mauricie–Centre-du-Québec',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006974/P-2QTRV0_TRV/master.m3u8',
                'id' => '24ce9e2c-41b1-48b8-9cbf-c26ca333aa80',
            ],
            [
                'code_name' => 'nordontario', // 26
                'name' => $name . ' Nord de l’Ontario',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006972/P-2OSUB0_SUB/master.m3u8',
                'id' => '9b5ac7f2-0fb1-405b-ae77-c867ae3c3136',
            ],
            [
                'code_name' => 'nouveaubrunswick', // 24
                'name' => $name . ' Nouveau-Brunswick',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006952/P-2EMCT0_MCT/master.m3u8',
                'id' => 'ad0173f8-9c5d-4f14-84b5-a8e83fce32fc',
            ],
            [
                'code_name' => 'nouvelleecosse', // 25 (and 19)
                'name' => $name . ' Nouvelle-Écosse et Terre-Neuve-et-Labrador',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006950/P-2EMCT2_HAL/master.m3u8',
                'id' => '63db371f-b479-4281-88e3-bea99a3202cf',
            ],
            [
                'code_name' => 'ottawagatineau', // 12
                'name' => $name . ' Ottawa–Gatineau',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006652/P-2OOTT0_OTT/master.m3u8',
                'id' => '999b4402-d422-4176-a902-cf60f83740bb',
            ],
            [
                'code_name' => 'quebec', // 9
                'name' => $name . ' Québec',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006953/P-2QQUE0_QUE/master.m3u8',
                'id' => 'a920b1af-979f-4040-a154-f25e7dbf21b5',
            ],
            [
                'code_name' => 'saguenay', // 10
                'name' => $name . ' Saguenay–Lac-Saint-Jean',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006969/P-2QSAG0_SAG/master.m3u8',
                'id' => 'cbd3f789-b4bf-42a1-9772-5a7c232973d8',
            ],
            [
                'code_name' => 'saskatchewan', // 16
                'name' => $name . ' Saskatchewan',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006954/P-2SREG0_REG/master.m3u8',
                'id' => '2081b82f-4f24-42cb-8dc6-f04588de9068',
            ],
            [
                'code_name' => 'toronto', // 27
                'name' => $name . ' Toronto',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006973/P-2OTOR0_TOR/master.m3u8',
                'id' => '6ff0ec72-603e-47e1-8624-a29ffe9769d1',
            ],
            [
                'code_name' => 'windsor', // 28
                'name' => $name . ' Windsor',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://rcavliveaudio.akamaized.net/hls/live/2006976/P-2OWDR0_WDR/master.m3u8',
                'id' => 'b3d3c526-446f-41ac-a31d-14c29aedb659',
            ],
        ];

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

        // Montréal, the main one, named like the regions
        $this->connection->executeQuery(
            "UPDATE sub_radio SET code_name = '" . $prefix . "_montreal', name = '" . $name . " Montréal' WHERE id = 105;"
        );

        // the other streams of the same station (call sign) or feed redirect to the ones used above.
        // redirect_to is followed in one hop: the ones already redirected (most to the CBF-FM-8 one, which is redirected now) are pointed again.
        $duplicates = [
            // Montréal (main stream, ici_premiere_main)
            '38077b46-8440-4f41-9ff6-cf50c6384307' => [
                '2a54f04e-d1b8-11e9-a861-52543be04c81', // ICI Radio-Canada Première
                '5cf7b60c-f5cf-45bc-a695-af751872a380', // CBF-FM
                'eec11504-01d3-4ec0-8b8f-152fb4fc9bee', // CBF-FM
                '03a318f0-64b0-4808-b45e-254f1a131681', // ICI Première - Montreal, QC
                '7b31ad44-8514-49c4-a5d1-36408f3f0928', // Radio-Canada Ici Première - Montréal
                'd1229ae6-3fa4-4d02-8d83-7b6ab8b6b08e', // Radio Canada Ici Première - Montréal, QC
                'cc527ea6-060f-4fe8-b31a-cad732ff7d3e', // ICI Radio-Canada Première Montréal
                '8c957443-7a60-4fa2-9597-a30dac191a70', // Radio Canada Montreal
            ],
            // Abitibi-Témiscamingue
            '7a62124f-4209-4d73-a205-c828f2348eed' => [
                'a94686d2-e912-40b6-857d-0877d6bc094f', // CHLM-FM
                '9d929662-36f3-47f7-b6b5-1b24498935cd', // CHLM-FM
            ],
            // Alberta
            '8c8a75f6-70b0-446c-8450-022c077c7301' => [
                '1a129f85-03bb-4ed8-8b0c-f23607e64c73', // Radio Canada Ici Première (Alberta) Edmonton
                '05cb950f-6698-4225-a7fc-b971008e9afc', // CHFA-5-FM
                'd4ec543c-9edd-4143-933b-769998f25fd0', // CHFA-5-FM
            ],
            // Bas-Saint-Laurent
            'cc7e30a2-4f86-43db-b457-ce45578160fb' => [
                '0f656325-78a0-4a30-9485-835778c004be', // CJBR
                'b4b5fa09-82ee-4dd1-835b-823c7f6d1479', // CJBR
            ],
            // Colombie-Britannique et Grand Nord
            '591184da-b263-4cd0-843b-3018cdbbafa8' => [
                '8beda574-ecc1-4b64-ad4a-774ad971d425', // CFWY-FM (Whitehorse)
                '694ae994-9424-4d5c-865b-c7547f94caeb', // CFWY-FM (Whitehorse)
            ],
            // Côte-Nord
            'dfe9000e-0a11-4ec2-91fd-e140177ea4b2' => [
                '16217e0b-c74a-4ebf-9290-67a4b75b69e2', // CBSI-FM
                '33710812-9035-4796-a382-524dc1ccba43', // CBSI-FM
            ],
            // Estrie
            '142fcb70-82a5-40b5-aad9-6d4ec2b7191d' => [
                '16771866-97da-4846-bcd4-ea6b14d8a3bf', // Première Chaîne Sherbrooke - CBF-FM-10
                '0a6bbef2-1c78-4a4f-8459-870007e84518', // Première Chaîne Sherbrooke - CBF-FM-10
            ],
            // Gaspésie–Îles-de-la-Madeleine
            '017d2d84-54a6-454c-9fe5-a54f63b28db1' => [
                '7abf74af-dab5-408d-8541-a21bf6d73c2f', // CBGA-FM
                '4bc51d88-333a-4dec-86f4-3384c75b5102', // CBGA-FM
            ],
            // Île-du-Prince-Édouard
            '52ba7a23-6604-49ef-a192-7185d5cc7e73' => [
                '5ce2e8e1-d49a-413f-a197-3447fdb46cab', // CBAF-FM-15
                '1ea7a39d-3d99-4981-bf88-56052698bfa3', // CBAF-FM-15
            ],
            // Manitoba
            'f68c4beb-72d8-46e6-987f-cedb21406dd9' => [
                'afd1d2b0-f1dd-4f2b-8bf3-1f1d433e8cc6', // CKSB-8-FM
                'e8d703a6-e42f-4f13-a754-975c72f624f9', // CKSB-8-FM
            ],
            // Mauricie–Centre-du-Québec
            '24ce9e2c-41b1-48b8-9cbf-c26ca333aa80' => [
                'b9e83659-740e-11ea-b1cf-52543be04c81', // CBF-FM-8 (Trois-Rivières, the url was the Montréal one)
                '97fd1398-08f2-4ec8-bffd-41157d858684', // CBF-FM-8 (Trois-Rivières, the url was the Montréal one)
                'fe2106e4-362e-4354-abf7-346bbeec1e0f', // SRC Trois-Rivières
            ],
            // Nord de l’Ontario
            '9b5ac7f2-0fb1-405b-ae77-c867ae3c3136' => [
                '31fabfc0-f1ea-4ed3-a8a7-b3d666fa74d6', // CBON-FM
                'f23e4f0b-45df-4ad2-aa17-d6fe31c8012c', // CBON-FM
            ],
            // Nouveau-Brunswick
            'ad0173f8-9c5d-4f14-84b5-a8e83fce32fc' => [
                'e079fb88-46d7-4525-8346-a965bf148e37', // CBAF-FM
                '0d851431-6e95-4229-bce2-7c17e0791d8b', // CBAF-FM
                'ed952d8c-b7a2-4666-97e8-bb9f1e2a62bd', // ICI Première Nouveau-Brunswick
                '7f52cbda-a9ad-42e6-96e4-b9d0cbaa4ce4', // ICI Radio-Canada Première Nouveau-Brinswick
                'b47f7549-2548-4875-8173-2f6168aeab0e', // Ici Radio-Canada Première (CBAF-FM feed)
            ],
            // Nouvelle-Écosse et Terre-Neuve-et-Labrador
            '63db371f-b479-4281-88e3-bea99a3202cf' => [
                '7fac8ae3-529c-426f-8099-8eb2a6f145c3', // CBAF-FM-16 (CBAF-FM-5 Halifax feed)
                '71b73673-5969-4309-81f3-b35b1c3b18e6', // CBAF-FM-16 (CBAF-FM-5 Halifax feed)
            ],
            // Ottawa–Gatineau
            '999b4402-d422-4176-a902-cf60f83740bb' => [
                '1acf4213-8c02-41d8-8e37-2721b1a88376', // Radio Canada Ici Première (Ottawa-Gatineau) Ottawa, ON
                '2dbab270-4979-4f88-86b0-2aaf56858997', // ICI Radio-Canada Première Ottawa-Gatineau
                'c823a585-fc4e-4e3b-aa6e-6e25f4e1ec47', // CBOF-FM
                '1081b597-4904-4bc3-9de9-378196995004', // CBOF-FM
            ],
            // Québec
            'a920b1af-979f-4040-a154-f25e7dbf21b5' => [
                '150085c6-b9e5-11e9-acb2-52543be04c81', // CBV 106.3 Québec (Capitale-Nationale)
                '5c032557-14c3-4474-81d8-a3cef100b984', // CBV-FM
                'ab626551-3bdc-41f2-a5d7-fc14a0f805bd', // CBV-FM
            ],
            // Saguenay–Lac-Saint-Jean
            'cbd3f789-b4bf-42a1-9772-5a7c232973d8' => [
                '6736ec56-ffc2-4ec6-a5bc-6626eb56af8a', // ICI Radio-Canada Première Saguenay Lac Saint-Jean
                '03e92f38-98ef-429b-b291-6fe9029e050b', // CBJ-FM
                'ce3129ac-6a2a-49fa-b309-90216d7ede40', // CBJ-FM
            ],
            // Saskatchewan
            '2081b82f-4f24-42cb-8dc6-f04588de9068' => [
                '3bda95ba-8a77-4609-b097-2c4e0dea03b4', // CKSF-FM (CBKF-FM feed)
                '5050990e-de04-433d-a4f8-e573cf1cf825', // CKSF-FM (CBKF-FM feed)
            ],
            // Toronto
            '6ff0ec72-603e-47e1-8624-a29ffe9769d1' => [
                'f8880cf5-60f3-4703-91d6-8c614798d72c', // CJBC-1-FM
                '31a8de3c-b96d-4774-8c4a-dab872d81e31', // CJBC-1-FM
                'b14eb284-7343-427f-bdfc-9bedd935b4fa', // French Radio Toronto
            ],
            // Windsor
            'b3d3c526-446f-41ac-a31d-14c29aedb659' => [
                '05e10dad-fea8-4d39-bc2f-02312fde08a0', // CBEF-2-FM
                '6c70c516-ef8c-4f47-8297-beb49f5b82cc', // CBEF-2-FM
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
