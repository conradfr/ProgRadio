<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261126163341 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $prefix = 'frequenceplus';
        $name = 'Fréquence Plus';
        $radioId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM radio');
        $subRadioId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM sub_radio');
        $website = 'https://www.frequenceplus.fr';
        $streamSongId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM stream_song');

        $radios = [
            [
                'code_name' => $prefix,
                'name' => $name,
                'category' => 2,
                'collection' => 3,
                'share' => 0,
                'country' => 'FR',
                'timezone' => 'Europe/Paris'
            ],
        ];

        $subRadios = [
            [
                'code_name' => 'main',
                'name' => $name,
                'main' => 'true',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://freqplus.ice.infomaniak.ch/freqplus-high.mp3',
                'id' => '4a656a75-2754-4939-8b42-17e01f5abfd5',
            ],
            [
                'code_name' => 'autun',
                'name' => $name . ' Autun',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-autun.ice.infomaniak.ch/fplus-autun-128.mp3',
                'id' => 'ba741b78-6c2f-4bb9-b8ca-e03e01094725',
            ],
            [
                'code_name' => 'beaune',
                'name' => $name . ' Beaune',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-beaune.ice.infomaniak.ch/fplus-beaune-128.mp3',
                'id' => 'e5301a91-b7d4-44ad-813f-4c2dc23beb72',
            ],
            [
                'code_name' => 'chalon_sur_saone',
                'name' => $name . ' Chalon-sur-Saône',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-chalonsursaone.ice.infomaniak.ch/fplus-chalonsursaone-128.mp3',
                'id' => '80e834aa-7db6-40da-85b4-60c92c30695b',
            ],
            [
                'code_name' => 'cosne_cours_sur_loire',
                'name' => $name . ' Cosne-Cours-sur-Loire',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-cosnesurloire.ice.infomaniak.ch/fplus-cosnesurloire-128.mp3',
                'id' => '1ee1f59a-ef05-44c0-be56-616f97b2240f',
            ],
            [
                'code_name' => 'dijon',
                'name' => $name . ' Dijon',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-dijon.ice.infomaniak.ch/fplus-dijon-128.mp3',
                'id' => 'f74d9863-58e4-4538-8be4-2f330a2ceaa7',
            ],
            [
                'code_name' => 'le_creusot',
                'name' => $name . ' Le Creusot',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://frequenceplus71.ice.infomaniak.ch/frequenceplus71-128.mp3',
                'id' => '9606dfa3-0601-11e8-ae97-52543be04c81',
            ],
            [
                'code_name' => 'montceau_les_mines',
                'name' => $name . ' Montceau-les-Mines',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://frequenceplus71.ice.infomaniak.ch/frequenceplus71-128.mp3',
                'id' => 'f6dcff58-8bdb-4ac2-9c5a-25af24844cfd',
            ],
            [
                'code_name' => 'besancon',
                'name' => $name . ' Besançon',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-besancon.ice.infomaniak.ch/fplus-besancon-128.mp3',
            ],
            [
                'code_name' => 'champagnole',
                'name' => $name . ' Champagnole',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-champagnole.ice.infomaniak.ch/fplus-champagnole-128.mp3',
                'id' => 'adb3a570-19cd-4691-85cf-ac834c6e82ce',
            ],
            [
                'code_name' => 'dole',
                'name' => $name . ' Dole',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-dole.ice.infomaniak.ch/fplus-dole-128.mp3',
                'id' => 'f18b0568-be81-46e2-a956-103db2b36bec'
            ],
            [
                'code_name' => 'les_rousses',
                'name' => $name . ' Les Rousses',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-stclaude.ice.infomaniak.ch/fplus-stclaude-128.mp3',
                'id' => '3ca584b9-c6fd-4af2-bdcb-7466c803dba0',
            ],
            [
                'code_name' => 'lons_le_saunier',
                'name' => $name . ' Lons-le-Saunier',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-lonslesaunier.ice.infomaniak.ch/fplus-lonslesaunier-128.mp3',
                'id' => '95037409-c9aa-45e7-a2ab-14a7c46fd9ad',
            ],
            [
                'code_name' => 'morez',
                'name' => $name . ' Morez',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-stclaude.ice.infomaniak.ch/fplus-stclaude-128.mp3',
                'id' => 'e471f089-f9ed-4882-89dd-6957bb681083',
            ],
            [
                'code_name' => 'poligny',
                'name' => $name . ' Poligny',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-dole.ice.infomaniak.ch/fplus-dole-128.mp3',
                'id' => '4c8e5f56-b520-44ef-b05a-bcf72f9b3363',
            ],
            [
                'code_name' => 'saint_claude',
                'name' => $name . ' Saint-Claude',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-stclaude.ice.infomaniak.ch/fplus-stclaude-128.mp3',
                'id' => '5ff1e6a4-0968-4d74-a099-641bc40fdcaa',
            ],
            [
                'code_name' => 'strasbourg',
                'name' => $name . ' Strasbourg',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://fplus-strasbourg.ice.infomaniak.ch/fplus-strasbourg-128.mp3',
                'id' => '1bc84438-3d2d-49f9-a381-d57b584809c1',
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
                    "UPDATE stream SET name = '"  . $mainSubRadios[$i]['name'] . "', stream_url = '" . $mainSubRadios[$i]['url'] . "', internal_use_img = false, radio_id = " . $radioId . ", is_main_radio = " . $mainSubRadios[$i]['main'] . ", is_sub_radio = TRUE, sub_radio_id = " . ($i + $subRadioId) . ", radio_stream_code_name = '" . $prefix . '_' . $mainSubRadios[$i]['code_name'] ."', own_logo = " . ($mainSubRadios[$i]['main'] ? 'FALSE' : 'TRUE') . ", stream_song_id = " . ($streamSongId ?? 'NULL') . ", stream_song_code_name = '"  . ($streamSongId ? $mainSubRadios[$i]['code_name'] : 'NULL') . "', website = '" . $website . "' WHERE id = '" . $mainSubRadios[$i]['id'] . "';"
                );
            } else {
                $streamId = \Symfony\Component\Uid\Uuid::v4()->toRfc4122();

                $this->connection->executeQuery(
                    "INSERT INTO stream (id, name, country_code, language, own_logo, stream_url, original_stream_url, internal_use_img, radio_id, is_main_radio, is_sub_radio, sub_radio_id, radio_stream_code_name, stream_song_id, stream_song_code_name, website) VALUES ('"
                    . $streamId . "','" . $mainSubRadios[$i]['name'] . "','FR','french',FALSE,'" . $mainSubRadios[$i]['url'] . "','" . $mainSubRadios[$i]['url'] . "', false, " . $radioId . ',' . $mainSubRadios[$i]['main'] . ", TRUE, " . ($i + $subRadioId) . ", '" . $prefix . '_' . $mainSubRadios[$i]['code_name'] . "'," . ($streamSongId ?? 'NULL') . "," . ($streamSongId ? "'" . $mainSubRadios[$i]['code_name'] . "'" : 'NULL') . ", '" . $website . "');"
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
                    . $streamId . "','" . $otherSubRadios[$i]['name'] . "','FR','french',TRUE,'" . $otherSubRadios[$i]['url'] . "','" . $otherSubRadios[$i]['url'] . "', false, " . $radioId . ',' . $otherSubRadios[$i]['main'] . ", FALSE, null, '" . $prefix . '_' . $otherSubRadios[$i]['code_name'] . "'," . ($streamSongId ?? 'NULL') . "," . ($streamSongId ? "'" . $otherSubRadios[$i]['code_name'] . "'" : 'NULL') . ");"
                );
            }
        }
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs

    }
}
