<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261127181129 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $prefix = 'contactfm';
        $name = 'Radio Contact';
        $radioId = 71;
        $subRadioId = (int) $this->connection->fetchOne('SELECT COALESCE(MAX(id), 0) + 1 FROM sub_radio');
        $website = 'https://www.radiocontact.fr/';
        $streamSongId = 40;
//        $streamSongId = null;

        $subRadios = [
            [
                'code_name' => 'abbeville',
                'name' => $name . ' Abbeville',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/5phy5mb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'amiens',
                'name' => $name . ' Amiens',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/rvcm6qb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'arras',
                'name' => $name . ' Arras',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/ctbzdbb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'beauvais',
                'name' => $name . ' Beauvais',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/ffptnxb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'boulogne',
                'name' => $name . ' Boulogne-sur-Mer',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/63uxseb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'calais',
                'name' => $name . ' Calais',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/5ngk1gb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'chalons_en_champagne',
                'name' => $name . ' Châlons-en-Champagne',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/4q4me5b2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'charleville_mezieres',
                'name' => $name . ' Charleville-Mézières',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/2xcbq8b2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'compiegne_st_just',
                'name' => $name . ' Compiègne - St-Just-en-Chaussée',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/mh4hetb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'creil',
                'name' => $name . ' Creil',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/88qf4zb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'douai',
                'name' => $name . ' Douai',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/7wzga4a2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'epernay',
                'name' => $name . ' Épernay',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/em84b6b2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'hesdin_le_touquet',
                'name' => $name . ' Hesdin - Le Touquet',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/v587ndb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'laon',
                'name' => $name . ' Laon',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/15ns61b2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'lens_bethune',
                'name' => $name . ' Lens - Béthune',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/zth5aab2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'lille',
                'name' => $name . ' Lille',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/331gvpa2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'maubeuge',
                'name' => $name . ' Maubeuge',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/42vwv7a2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'noyon',
                'name' => $name . ' Noyon',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/u85hcub2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'peronne',
                'name' => $name . ' Péronne',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/hnyv7pb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'reims',
                'name' => $name . ' Reims',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/efgm72b2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'st_omer',
                'name' => $name . ' St-Omer',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/rv3s6kb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'st_quentin',
                'name' => $name . ' St-Quentin',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/gabqmwb2403vv',
                'id' => null,
            ],
            [
                'code_name' => 'valenciennes',
                'name' => $name . ' Valenciennes',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => true,
                'url' => 'https://stream.rcs.revma.com/66h5n5a2403vv',
                'id' => null,
            ],
            [
                'code_name' => '80s',
                'name' => $name . ' 80s',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => false,
                'url' => 'https://stream.rcs.revma.com/1kpby05at18uv',
                'id' => '0fd25b9e-3588-4273-8a41-4794a99ffcc0',
            ],
            [
                'code_name' => '90s',
                'name' => $name . ' 90s',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => false,
                'url' => 'https://stream.rcs.revma.com/uge5n8zat18uv',
                'id' => 'a870e90a-913d-4722-aeac-eb5de818ffcf',
            ],
            [
                'code_name' => '2000',
                'name' => $name . ' 2000',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => false,
                'url' => 'https://stream.rcs.revma.com/yev075zat18uv',
                'id' => '05aa833e-fb8a-4b83-bda9-1fd13b45e0de',
            ],
            [
                'code_name' => 'chill',
                'name' => $name . ' Chill',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => false,
                'url' => 'https://stream.rcs.revma.com/b3pvxr0at18uv',
                'id' => 'dd450dcb-0012-47a4-a593-86c64366b21e',
            ],
            [
                'code_name' => 'enjoy',
                'name' => $name . ' Enjoy',
                'main' => 'false',
                'radio_id' => $radioId,
                'sub_radio' => false,
                'url' => 'https://stream.rcs.revma.com/6pk4ppv7f18uv',
                'id' => 'c4c39d02-07c4-4b42-806f-981e458b5692',
            ],
        ];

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
                    "UPDATE stream SET name = '"  . $otherSubRadios[$i]['name'] . "', stream_url = '" . $otherSubRadios[$i]['url'] . "', internal_use_img = false, radio_id = " . $radioId . ", is_main_radio = " . $otherSubRadios[$i]['main'] . ", is_sub_radio = FALSE, sub_radio_id = NULL, radio_stream_code_name = '" . $prefix . '_' . $otherSubRadios[$i]['code_name'] ."', own_logo = TRUE, stream_song_id = " . ($streamSongId ?? 'NULL') . ", stream_song_code_name = "  . ($streamSongId ? "'" . $otherSubRadios[$i]['code_name'] . "'" : 'NULL') . ", website = '" . $website . "' WHERE id = '" . $otherSubRadios[$i]['id'] . "';"
                );
            } else {
                $streamId = \Symfony\Component\Uid\Uuid::v4()->toRfc4122();

                $this->connection->executeQuery(
                    "INSERT INTO stream (id, name, country_code, language, own_logo, stream_url, original_stream_url, internal_use_img, radio_id, is_main_radio, is_sub_radio, sub_radio_id, radio_stream_code_name, stream_song_id, stream_song_code_name, website) VALUES ('"
                    . $streamId . "','" . $otherSubRadios[$i]['name'] . "','FR','french',TRUE,'" . $otherSubRadios[$i]['url'] . "','" . $otherSubRadios[$i]['url'] . "', false, " . $radioId . ',' . $otherSubRadios[$i]['main'] . ", FALSE, null, '" . $prefix . '_' . $otherSubRadios[$i]['code_name'] . "'," . ($streamSongId ?? 'NULL') . "," . ($streamSongId ? "'" . $otherSubRadios[$i]['code_name'] . "'" : 'NULL') . ", '" . $website . "');"
                );
            }
        }
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs

    }
}
