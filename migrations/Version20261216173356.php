<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261216173356 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $prefix = 'kifradio';
        $name = 'KIF Radio';
        $radioId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM radio');
        $subRadioId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM sub_radio');
        $timezone = 'Europe/Paris';
        $country = 'FR';
        $language = 'fr';
        $website = 'https://www.kifradio.com/v2/';
        $streamSongId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM stream_song');
        $webradioCustomLogo = true;
//        $streamSongId = null;

        // own_logo of the webradios (streams not tied to a sub radio): not set when $webradioCustomLogo is null
        $webradioOwnLogo = $webradioCustomLogo === null ? null : ($webradioCustomLogo ? 'TRUE' : 'FALSE');
        $sqlString = fn (?string $value): string => $value === null ? 'NULL' : $this->connection->quote($value);

        $radios = [
            [
                'code_name' => $prefix,
                'name' => $name,
                'category' => 2,
                'collection' => 9,
                'share' => 0,
                'country' => $country,
                'timezone' => $timezone
            ],
        ];

        $subRadios = [
            [
                'code_name' => 'main',
                'name' => $name,
                'main' => 'true',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'slogan' => "Funk, House & Disco",
                'url' => 'https://cast.magicstreams.gr:9107/stream',
                'id' => 'c8767522-044f-4ec1-9bae-950ba621ad7c',
            ],
            [
                'code_name' => 'hits',
                'name' => $name . ' Hits',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => false,
                'slogan' => "Today's Best Hits Only",
                'url' => 'https://cast.magicstreams.gr:9134/stream',
                'id' => '231f057a-fdd9-4c80-bb4e-d5b94e46d47c',
            ],
            [
                'code_name' => 'cool',
                'name' => $name . ' Cool',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => false,
                'slogan' => "Soft Pop, Smooth Jazz & RnB",
                'url' => 'https://cast.magicstreams.gr:9121/stream',
                'id' => '239ca2e0-72ce-4ea7-ad7c-bc6396fa5542',
            ],
            [
                'code_name' => 'rock',
                'name' => $name . ' Rock',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => false,
                'slogan' => "Rock & West Coast",
                'url' => 'https://cast.magicstreams.gr:9131/stream',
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
                    "UPDATE stream SET name = '"  . $mainSubRadios[$i]['name'] . "', stream_url = '" . $mainSubRadios[$i]['url'] . "', internal_use_img = false, radio_id = " . $radioId . ", is_main_radio = " . $mainSubRadios[$i]['main'] . ", is_sub_radio = TRUE, sub_radio_id = " . ($i + $subRadioId) . ", radio_stream_code_name = '" . $prefix . '_' . $mainSubRadios[$i]['code_name'] ."', own_logo = " . ($mainSubRadios[$i]['main'] ? 'FALSE' : 'TRUE') . ", stream_song_id = " . ($streamSongId ?? 'NULL') . ", stream_song_code_name = '"  . ($streamSongId ? $mainSubRadios[$i]['code_name'] : 'NULL') . "', website = '" . $website . "', slogan = " . $sqlString($mainSubRadios[$i]['slogan'] ?? null) . " WHERE id = '" . $mainSubRadios[$i]['id'] . "';"
                );
            } else {
                $streamId = \Symfony\Component\Uid\Uuid::v4()->toRfc4122();

                $this->connection->executeQuery(
                    "INSERT INTO stream (id, name, country_code, language, own_logo, stream_url, original_stream_url, internal_use_img, radio_id, is_main_radio, is_sub_radio, sub_radio_id, radio_stream_code_name, stream_song_id, stream_song_code_name, website, slogan) VALUES ('"
                    . $streamId . "','" . $mainSubRadios[$i]['name'] . "','" . $country . "','" . $language . "',FALSE,'" . $mainSubRadios[$i]['url'] . "','" . $mainSubRadios[$i]['url'] . "', false, " . $radioId . ',' . $mainSubRadios[$i]['main'] . ", TRUE, " . ($i + $subRadioId) . ", '" . $prefix . '_' . $mainSubRadios[$i]['code_name'] . "'," . ($streamSongId ?? 'NULL') . "," . ($streamSongId ? "'" . $mainSubRadios[$i]['code_name'] . "'" : 'NULL') . ", '" . $website . "', " . $sqlString($mainSubRadios[$i]['slogan'] ?? null) . ");"
                );
            }
        }

        for ($i = 0; $i < count($otherSubRadios); $i++) {
            if (!empty($otherSubRadios[$i]['id'])) {
                $this->connection->executeQuery(
                    "UPDATE stream SET name = '"  . $otherSubRadios[$i]['name'] . "', stream_url = '" . $otherSubRadios[$i]['url'] . "', internal_use_img = false, radio_id = " . $radioId . ", is_main_radio = " . $otherSubRadios[$i]['main'] . ", is_sub_radio = FALSE, sub_radio_id = NULL, radio_stream_code_name = '" . $prefix . '_' . $otherSubRadios[$i]['code_name'] ."'" . ($webradioOwnLogo === null ? '' : ', own_logo = ' . $webradioOwnLogo) . ", stream_song_id = " . ($streamSongId ?? 'NULL') . ", stream_song_code_name = "  . ($streamSongId ? "'" . $otherSubRadios[$i]['code_name'] . "'" : 'NULL') . ", slogan = " . $sqlString($otherSubRadios[$i]['slogan'] ?? null) . " WHERE id = '" . $otherSubRadios[$i]['id'] . "';"
                );
            } else {
                $streamId = \Symfony\Component\Uid\Uuid::v4()->toRfc4122();

                $this->connection->executeQuery(
                    "INSERT INTO stream (id, name, country_code, language, own_logo, stream_url, original_stream_url, internal_use_img, radio_id, is_main_radio, is_sub_radio, sub_radio_id, radio_stream_code_name, stream_song_id, stream_song_code_name, slogan) VALUES ('"
                    . $streamId . "','" . $otherSubRadios[$i]['name'] . "','" . $country . "','" . $language . "'," . ($webradioOwnLogo ?? 'NULL') . ",'" . $otherSubRadios[$i]['url'] . "','" . $otherSubRadios[$i]['url'] . "', false, " . $radioId . ',' . $otherSubRadios[$i]['main'] . ", FALSE, null, '" . $prefix . '_' . $otherSubRadios[$i]['code_name'] . "'," . ($streamSongId ?? 'NULL') . "," . ($streamSongId ? "'" . $otherSubRadios[$i]['code_name'] . "'" : 'NULL') . ", " . $sqlString($otherSubRadios[$i]['slogan'] ?? null) . ");"
                );
            }
        }
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs

    }
}
