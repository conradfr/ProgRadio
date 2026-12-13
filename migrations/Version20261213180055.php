<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Live songs of the streams missed for the radios using the same system (GenericLoveradio in progradio_api).
 * The code name is the one of the station really played by the stream url: the urls of the stations that
 * don't exist anymore are redirected to another one.
 */
final class Version20261213180055 extends AbstractMigration
{
    // new stream_song entries, id => code name
    private const array STREAM_SONGS = [
        176 => 'sunshine_live',
        177 => 'nora_webstreams',
    ];

    // stream_song code name => [stream id => stream_song_code_name]
    private const array STREAMS = [
        'radio80s80s' => [
            '6b2d2a49-c7ed-4c8f-94a8-7baa21336728' => 'bayern', // 80s80s BAYERN
            'b09a22cb-a4ce-4cd4-b533-18cd5a64897d' => 'christmas', // 80s80s - Xmas
            '963194ef-0601-11e8-ae97-52543be04c81' => 'christmas', // 80s80s Christmas
            '88046e2c-eca6-4ba9-8bab-942135eb1f2c' => 'christmas', // Weihnachtsmusik - 80er Weihnachten
            'da3538e0-0b2f-4ae5-ad8c-ddc793d51290' => 'dance', // Dance
            '3b6c5f03-bb15-40ee-a07f-7b980215b6c4' => 'deutsch', // 80s80s Deutsch
            '5f9c3c0e-5282-49ae-a1ae-8ddba514acd2' => 'games', // 80s80s Games
            'ef1e34c8-daa7-4d7e-bbe5-33eefd0f0388' => 'livestream', // ytvws
            '0b1bc67b-4e67-44a0-86a5-85473a91a591' => 'love', // Golden Times Radio
            '6f8fb9a8-8f88-488d-9f11-bb1773da1244' => 'mv', // 8080MV
            '934827a6-857c-4eaf-ae4d-b70399b7136f' => 'nds', // 80s80s NDS
            '48e5e627-ffe6-4731-b1ed-ff41bbf1bb86' => 'nrw', // 80s80s NRW
        ],
        'radio90s90s' => [
            '140e101c-068c-45a0-8060-c03cde63743c' => 'christmas', // 90s90s Christmas
            '5fca011d-0846-4714-8c79-25b361012f75' => 'christmas', // Weihnachtsmusik - 90er Weihnachten
            'be2f441c-0fe9-4b3f-b0cd-435cea3cf358' => 'dab+', // 90s 90s
            'c47c4814-9f9b-4155-9c56-7d5bf3b1e219' => 'hiphop_essentials', // 90s90s - HIPHOP-ESSENTIALS
            '47336bd4-4bbf-412a-bf83-b2d07e0122ae' => 'livestream', // 90s90s 90er Hits
            'ff6a63b7-18a9-4a92-b49f-575cd376e4e0' => 'reggae', // 9090s - Reggae
            'a4c3f7e9-4b16-4566-8dc5-7f9b45faaca1' => 'soul_rnb', // 90s90s Black & RnB
            '5051abf0-2a74-40be-ba0c-2164d5a4c110' => 'techno_essentials', // 90s90s - TECHNO - ESSENTIALS
        ],
        'radiobob' => [
            '57b71f96-b649-4800-ad38-8a46a0e8264c' => '2000_rock', // Radio BOB! - The BossHoss Roadshow
            '6b2f1ab0-7762-447b-b5b6-38de6e067acb' => '80_rock', // RADIO BOB! - BOBs 80er Rock
            'c0389a11-b475-43e9-8225-e1f8d5fdc186' => 'britpop', // RADIO BOB! - Britpop
            '498511d5-563f-4e81-96f2-9f0a09ccefb9' => 'christmas', // Weihnachtsmusik - Rock Weihnachten
            '54c576c3-0820-4b23-b8dc-58fdbc9b2066' => 'college_rock', // RADIO BOB! - College Rock
            '21e039bf-e669-4c9b-9c46-fed6146b8cb7' => 'folk', // RadioBOB! Folk Rock
            'c5203172-cc56-4b7d-9228-857e42064584' => 'fury', // Radio BOB! - Fury in the Slaughterhouse
            'fda4910d-82cf-46a5-85f3-240d4e005b98' => 'harte_saite', // RADIO BOB! - BOBs Harte Saite
            '628a0810-0f3a-4b5d-8258-5cfb114f335a' => 'iron_maiden', // Radio BOB! Iron Maden
            '852ab131-c557-4b98-8e9a-745a8b492553' => 'livestream', // Livestream National
            '67575343-1b6b-463b-89cb-557aa0313a24' => 'livestream', // RADIO BOB
            'c5779daf-2341-11e9-a80b-52543be04c81' => 'livestream', // RADIO BOB! - Dunkler Parabelritter
            '1c1e6f1b-3ccc-43a3-9bd1-a7bf80be6455' => 'livestream', // Radio BON national
            '94656a5d-87af-490e-9c2d-a1e8fe988d0f' => 'livestream', // Radiobib
            '648f3f74-6db2-4e8b-96c3-4f01feb30aa2' => 'livestream_hessen', // RADIO BOB! - Stream Hessen
            'f5df395e-8ff4-446c-89cb-41e04b9dca05' => 'livestream_nrw', // Radio BOB! - Rockt NRW
            '913a1cfb-d8cb-411f-8bdb-f65ed0f9f776' => 'livestream_sh', // RADIO BOB! - rockt Schleswig-Holstein
            '260ef97d-1f34-4149-8c41-e1fc148317f9' => 'metalcore', // RTG FM
            'c9392b71-b9ab-11e9-acb2-52543be04c81' => 'metallica', // RadioBOB! - Metallica
            '999d2cbf-8eb5-4f86-a0bd-e5289d97e2f3' => 'ozzy', // RadioBOB Ozzy
            '3c7f4935-3ec1-49f3-a51e-517337f62594' => 'rock_am_ring', // RADIO BOB - Rock am Ring
            'b97d37e9-c205-4d50-86b6-5a76101936ed' => 'rock_oldies', // RADIO BOB! - Rock Oldies
            'f0ae46d1-9259-4bc6-ace8-28b6e8e1f322' => 'sammet', // Radio BOB! - Die Tobias Sammet Rockshow
            'd88e893d-9764-4a00-8f38-2f4d2c9d2426' => 'sammet', // Radio BOB! - M. Sammet
            'd59e3e18-6c64-490b-a373-50ba8950a49c' => 'stoner', // RadioBob
            'ca2274f7-be69-4729-9747-7c3e22d29c8e' => 'summer_rock', // RADIO BOB! - BOBs Summer Rock Hits
            '2b049e48-45b4-4f56-85c8-3329b08995be' => 'symphonic_metal', // RadioBob
            '0e37ece1-7969-42d9-ac04-13bfdd3e8c10' => 'wacken', // RADIO BOB! - Wacken
        ],
        'deltaradio' => [
            '96120bb1-0601-11e8-ae97-52543be04c81' => 'alternative', // delta radio Alternative
            '57d9689a-a2b5-48f3-b1a0-8f477855f70b' => 'buzz', // delta radio - BBB
            '88e2c344-dd0d-11e9-a8ba-52543be04c81' => 'buzz', // delta radio - Buzz Beat Boutique
            '34a34fa6-27b8-47ab-8b97-449cd3e9e462' => 'der_best_rockpop', // delta radio - Der Best RockPop Reloaded
            '26eb5672-734d-4d1d-9c1e-927fde553298' => 'deutsch', // delta radio - Deustch
            '60facc3f-8498-4343-957b-a81c1ead313f' => 'deutsch_rap_klassiker', // delta radio - Deutsch Rap Klassiker
            '96120c73-0601-11e8-ae97-52543be04c81' => 'grunge', // delta radio Grunge
            '33c98348-767f-408d-9f3a-2b881f0b1d3a' => 'hardrock_metal', // delta radio - Hard Rock & Heavy Metal (Föhnfrisur)
            '96120df5-0601-11e8-ae97-52543be04c81' => 'hardrock_metal', // delta radio Countdown
            '96120f6d-0601-11e8-ae97-52543be04c81' => 'hardrock_metal', // delta radio Föhnfrisur
            '5c885f44-2c9e-4485-a8bb-b858f06eaff6' => 'hardrock_metal', // delta radio HARD ROCK & HEAVY METAL
            '96120d31-0601-11e8-ae97-52543be04c81' => 'indie', // delta radio Indie
            '100e1010-7421-48b9-8a66-94c2b22049fb' => 'live', // delta radio - Heavy X-Mas
            'fedc2158-dd12-11e9-a8ba-52543be04c81' => 'live', // delta radio - KPop
            '94611866-6365-4566-961f-6607c6295f41' => 'live', // delta radio - Top 100 Black
            'b0ea1746-588f-48d9-8014-31a83a23312f' => 'live', // delta radio - Top 100 Rap
            '9648b449-0601-11e8-ae97-52543be04c81' => 'live', // delta radio HIP HOP
            'a335b126-af57-4458-a6c1-9c5f5820577a' => 'mallorca_party', // delta radio - Mallorca Party
            '1949c121-dd16-11e9-a8ba-52543be04c81' => 'mallorca_party', // delta radio - Top100 Malle Party
            'de14e6f7-54e6-4f47-8d06-44436eddce25' => 'top100_dance', // delta radio - Top 100 Dance
            '1adf162f-4377-44ac-830e-13a15f9a4eef' => 'top100_deutsch_rap', // delta radio - Top 100 Deutsch Rap
            'd0808e4b-a2f2-4f1c-bfaf-a8dd6f1cf7de' => 'top100_party', // delta radio - Top 100 Party
            '0a7d14d5-dd17-11e9-a8ba-52543be04c81' => 'top100_party', // delta radio - Top100 Party
            'd6da73a2-4029-41d3-853f-7a7d5946593b' => 'xmas', // Weihnachtsmusik - Alternative Weihnachten
        ],
        'regenbogen' => [
            'b7fc0d7a-a55f-11e9-a787-52543be04c81' => '2000er', // Radio Regenbogen - Just Black
            '9833cfb1-d3fa-4f6c-81bb-6aab7af94102' => '2010er', // Radio Regenbogen - Modern Pop
            '3be69ddb-e2f3-11e9-a8ba-52543be04c81' => 'latin_hits', // Radio Regenbogen Latin Hits
            'be117db0-aa84-41b0-98d9-f3ca9c0c5ec8' => 'mittelbaden', // Radio Regenbogen Mittelbaden
            'cf5f52c8-c08b-49c4-a513-fde8cb67ed32' => 'rein_neckar', // Boom Box Beilstein
            '2d13907e-ef7c-4bbd-a22c-5f75f940e679' => 'rein_neckar', // Radio Regenbogen - Hip-Hop & R'n'B
            '9b768bd6-ce91-46fa-8f32-9713ef29b124' => 'rein_neckar', // Radio Regenbogen - Konfetti-Party
            '2be198ef-cfe5-4d1f-b9d0-33af84ff20df' => 'rein_neckar', // Radio Regenbogen - Musical & Film Hits
            '67149971-b204-47b5-9c93-841485e37ff6' => 'rein_neckar', // Radio Regenbogen - Regenbogen Zwei
            '5d2ebc37-b5fa-4e0b-bfb3-4d6c2b079567' => 'rein_neckar', // Radio Regenbogen - Salsa-Party
            '007a3d2a-7ce4-41f2-be36-9852df6feb7e' => 'rockfm', // ROCK FM
            'd30a77c5-d4b3-40ec-923a-091954f6b7b9' => 'rockfm', // ROCK FM
            '13f65d92-05d7-447e-b9b0-41c2c5f3602a' => 'rockfm_2000er_rock', // ROCK FM - 2000er
            '35fd5494-3ca0-412f-8552-057a9d246f73' => 'rockfm_70er_rock', // REGENBOGEN 2  BEATLES
            '810350e8-8225-48a6-960b-15afae28861a' => 'rockfm_70er_rock', // ROCK FM - Beatles
            '64c5ff26-5c18-47c9-a3d8-3209170ed395' => 'rockfm_70er_rock', // ROCK FM 70ER ROCK
            '854c6952-f9bc-48e8-a791-985d95138a0e' => 'rockfm_80er_rock', // REGENBOGEN 2 - 80ER ROCK
            'f3b260be-bc4c-4481-a9f8-c118e79ee5d9' => 'rockfm_80er_rock', // REGENBOGEN 2  LIEDERMACHER
            '5d8b9f6e-09b4-4438-8461-960debc0f511' => 'rockfm_80er_rock', // ROCK FM 80ER ROCK
            '844039b7-7358-4246-9e1d-9d3599de8148' => 'rockfm_80er_rock', // ROCK FM LIEDERMACHER
            '02ebfdad-36b5-4e5f-a945-310337ed48d7' => 'rockfm_90er_rock', // REGENBOGEN 2  90ER ROCK
            '7a411214-67bc-4fe1-a5ab-63aac529529a' => 'rockfm_90er_rock', // ROCK FM 90ER ROCK
            'ab7ea421-5abd-40cf-a93c-928e86f38597' => 'rockfm_90er_rock', // ROCK FM GUNS 'N' ROSES
            '96473e28-0601-11e8-ae97-52543be04c81' => 'rockfm_90er_rock', // Radio Regenbogen - Guns N' Roses
            '8301bfc2-06f1-4e1e-85ef-be2ba8ae0726' => 'rockfm_alternative', // REGENBOGEN 2  COUNTRY
            'd72221fc-9479-4efb-832f-805c80eaf194' => 'rockfm_alternative', // ROCK FM ALTERNATIVE
            'd83e5c70-606e-4b38-aa7e-151371457c21' => 'rockfm_alternative', // ROCK FM COUNTRY
            '40e70b49-8d01-4856-9e1b-316d3ca7772e' => 'rockfm_alternative', // ROCK FM MODERN ROCK
            '902bdabb-8fcf-40c7-a77f-1f37c62c1f2c' => 'rockfm_bawue', // ROCK FM
            '270c8869-0bb4-40e0-af9a-fcc1f939814e' => 'rockfm_bawue', // ROCK FM BADEN-WÜRTTEMBERG
            '6cc7974c-e2f6-11e9-a8ba-52543be04c81' => 'rockfm_bawue', // Regenbogen 2
            '96a94c92-345f-4747-be25-893d94c6798f' => 'rockfm_christmas', // ROCK FM CHRISTMAS ROCK
            'cb05ba2f-f881-4ecf-b91b-6eeb0f7e00f3' => 'rockfm_classic_rock', // ROCK FM CLASSIC ROCK
            'dc7e3511-79b2-41f5-8b1f-a6e8098fcda4' => 'rockfm_classic_rock', // ROCK FM Classic Rock
            '8210a0c8-235f-4f0e-bdfe-aaa3559c2749' => 'rockfm_classic_rock', // ROCK FM ROLLING STONES
            'b2e472b4-e2ee-11e9-a8ba-52543be04c81' => 'rockfm_classic_rock', // Radio Regenbogen - Classic Rock
            'fbc99584-c90a-11e9-8502-52543be04c81' => 'rockfm_classic_rock', // Regenbogen Zwei Classic Rock
            '9b9b2da3-0b38-402d-ab5f-8486da660c6c' => 'rockfm_deutschrock', // REGENBOGEN 2  DEUTSCHROCK
            '0bc6cbc2-5b92-4691-b245-a661727f4b04' => 'rockfm_deutschrock', // ROCK FM DEUTSCHROCK
            '1382c2fb-0063-426c-bb64-98ed0d3548f3' => 'rockfm_etradio', // ET-Radio
            'da3ec801-b8f6-43b5-b252-574fd0cd3273' => 'rockfm_etradio', // ET-Radio - Dein Eurotransportradio
            'c5f3acc5-6cd6-4094-b2f2-d5d54d632884' => 'rockfm_festival', // FESTIVAL RADIO
            'fd6dde2e-218b-433c-8397-9c42ed293fe2' => 'rockfm_indie_rock', // ROCK FM INDIE ROCK
            'bbd29be8-e2ef-11e9-a8ba-52543be04c81' => 'rockfm_indie_rock', // Radio Regenbogen - Indie-Rock
            '50cf3448-c826-48df-a45b-179052090e0a' => 'rockfm_kuschelrock', // ROCK FM - Kuschelrock
            '76e95a1d-f92f-4096-9233-ed0c0a069f7b' => 'rockfm_legenden', // ROCK FM Legenden
            '0243c007-e2f1-11e9-a8ba-52543be04c81' => 'rockfm_legenden', // Radio Regenbogen - Metallica
            'ae648419-2ac9-431d-8933-deb732ad6c9c' => 'rockfm_metal', // ROCK FM METAL
            'b2eb04cc-2788-4e09-81db-9a13d79a6df0' => 'rockfm_metal', // ROCK FM METAL
            '45efffad-ba3a-4f83-a17e-3f66681eda67' => 'rockfm_metal', // Radio Regenbogen - Metal
            '9318a2f8-32f4-4799-81f0-f2994bc33f72' => 'rockfm_nur_die_musik', // ROCK FM - Nur die Musik
            'b33967ca-b846-400b-8f15-9d62021bbef3' => 'rockfm_nur_die_musik', // ROCK FM NUR MUSK
            '1aeb982c-1e45-4105-8bf8-c9b93de6f84d' => 'rockfm_rhein_neckar', // ROCK FM RHEIN-NECKAR
            '45b9e542-fcef-4513-a767-2a25c2d77fb9' => 'rockfm_rhein_neckar', // Regenbogen 2 Rhein-Neckar aac-128
            '20c5c241-b7c2-49bf-90b6-9afeab56d60b' => 'rockfm_rhein_neckar', // Regenbogen 2 Rhein-Neckar aac-64
            '31cb91a1-6a51-425f-8f49-1ba8eef0989f' => 'rockfm_rockparty', // ROCK FM - Rock Party
            'd55af6da-8409-4e1c-bbb2-4a2dbcfe96da' => 'soft_beat', // Shake!FM
            '8b44c7b6-5617-4944-8aa2-f1ac1f2252ab' => 'sommerhits', // Radio Regenbogen - Sommermix
            '5d657daf-e2ef-11e9-a8ba-52543be04c81' => 'tanzbar', // Radio Regenbogen - in the Mix
            'b93c29ca-521c-421e-bb78-8879015a65de' => 'top40', // Radio Regenbogen - Ed Sheeran
            '97a5eb65-e2f4-11e9-a8ba-52543be04c81' => 'unplugged', // Radio Regenbogen Unplugged
        ],
        'rpr1' => [
            '15f55ec0-7863-463c-af5c-2e4e401b0f2b' => '2000er', // RPR1. - 2000er Black
            'd991a032-1d8f-4270-85d7-fe6b4e281b6f' => '2000er', // RPR1. 2000er
            'fcab35fc-6539-4cfc-9824-e2cdf25ea53a' => '2000er', // RPR1. 2000er Pop
            'f9e4601b-3b70-11ea-8dd7-52543be04c81' => '2000er', // RPR1. 90er Black
            '8e5d08b8-ddee-11e9-a8ba-52543be04c81' => '2000er', // RPR1.2000er
            'bc7b6fbc-a8e7-4158-8508-0400a96ec597' => '2010er', // RPR1. - Modern Pop
            '6240e97a-6427-407a-a044-074a0cfae336' => '70er', // RPR1. - Original 70er
            '4cbd21e3-85df-40c7-acaa-2edd62cbcdc7' => '80er', // RPR1. - Best of 80's
            'ecc4958b-dd79-4521-a9e2-d969e2801162' => '90er', // RPR1. - 90er Rock
            'b7c9c744-cff4-4e3b-bfaa-21fad2d05f44' => '90er', // RPR1. 90er Pop
            '1167759f-ee6c-4ef5-9902-0a9161af4c77' => '90er_dance', // RPR1. - 90er Trash
            '62420136-2b06-4bf8-9cea-413d77fbb8d7' => 'koln', // RPR1. Köln/Bonn
            'b4d7079e-36ea-4ca4-bb30-f26d464c15a2' => 'livestream', // RPR1
            '11c91c30-93e3-419e-a9a9-e48fe5059de9' => 'livestream', // RPR1. - 2000er Dance
            '11917a46-dde8-11e9-a8ba-52543be04c81' => 'livestream', // RPR1. - Das Original
            '733bc357-932c-417d-8435-f86209aa52e1' => 'livestream', // RPR1. - Kim Wilde's 80er
            '25dc58d3-ff9c-4899-877f-817d17432e91' => 'livestream', // RPR1. - Live
            '5f15d219-962b-470f-8055-c691037f1995' => 'metal', // RPR1. - Heavy Metal
            '07f29327-7ddd-4654-a516-08066c0e3f5c' => 'musik_bar', // RPR1. - Musikbar
            'd1b2a91c-5849-40fa-bf3e-5d5669617a82' => 'nurburgring', // RPR1. - Radio Nürburgring
            '777bff5a-5ca5-41d3-b76b-0e77c3f4d6ae' => 'old_school_hip_hop', // RPR1. - Old School Hip-Hop
            '67c48925-e57f-46fe-8989-320096e5a4b9' => 'old_school_hip_hop', // RPR1. Oldschool Hip-Hop
            '61eca91f-f8df-4c53-9a84-dda7837c8441' => 'pappnasen', // RPR1. - Pappnasen
            'a7e28464-2d6e-4686-8698-aaef2ff3dc16' => 'pfalz', // RPR1. Pfalz
            'eeb8ec97-8e5b-477e-b83b-7a01d4a8b3cb' => 'rhein_neckar', // RPR1. Rhein-Neckar
            'ad7821bc-9215-4bbd-8f97-4d1feebf2c00' => 'sport_radio', // RPR1. - Sports Radio
            '559f27cb-371f-11e8-bb9b-52543be04c81' => 'sport_radio', // RPR1. Workout
            '5f925448-7729-4425-999f-2c634b1fa951' => 'trier', // RPR 1
            '6b151fbf-b3e1-4731-9829-68f3cd9437a8' => 'weihnachtslieder', // RPR1. - Weihnachten
            '9bd539a1-8c3a-47ac-851e-9eebe1c17fed' => 'weinstrasse', // Radio Weinstrasse
        ],
        'sunshine_live' => [
            '1d6cb61f-52c0-4d1e-89f6-60336c8a82a6' => '2000s', // Sunshine Live 2000er
            '7f4dc126-2a57-11e8-91bf-52543be04c81' => '80s', // Sunshine Live - Die 80er
            'd5de6dc5-2a58-11e8-91bf-52543be04c81' => '90s', // Sunshine Live - 90s Anthems
            '962c0376-0601-11e8-ae97-52543be04c81' => '90s', // Sunshine Live - Die 90er
            '110090bf-0af9-4341-98a4-4947fe5d4b7e' => 'afro_house', // Sunshine Live - Afro House
            '964be553-0601-11e8-ae97-52543be04c81' => 'afterhour', // Sunshine Live - Afterhour
            'ae037f5d-abec-4d01-9726-c9927906a804' => 'blue', // Sunshine Live Blue
            '5d4064ab-0628-421b-ae08-016480335002' => 'bounce', // SUNSHINE LIVE  Bounce
            '7e487787-b12d-47c8-8764-158731c05a59' => 'calm_flow', // Sunshine Live - Calm Flow by Karmaloft
            'ee636add-2a57-11e8-91bf-52543be04c81' => 'chillout', // Sunshine Live - Chillout
            'bb8d9a2c-2c32-4c8f-bb66-abda0f910e7e' => 'chillout', // Sunshine Live - Relax
            '57ccc89c-5665-411b-941b-46f41ca2bb93' => 'classic_vocal_house', // sunshine live - Classic & Vocal House
            'd965b9bd-c27d-4685-a7ae-bc33fd29ac8e' => 'classics', // Sunshine Live - Classics
            '688f39df-2a58-11e8-91bf-52543be04c81' => 'clubsound_berlin', // Sunshine Live - Clubsound Berlin
            '962c0432-0601-11e8-ae97-52543be04c81' => 'drum_and_bass', // Sunshine Live - Drum 'N' Bass
            '96108f48-0601-11e8-ae97-52543be04c81' => 'edm', // Sunshine Live - EDM
            '4ecb0e05-f550-4467-a33f-f0ff0416c9e0' => 'electrique_cafe', // Sunshine Live - Électrique Café
            'a418d17b-5cb0-4fbe-8e12-3ef912038208' => 'eurodance', // Sunshine Live - Eurodance
            '962c0681-0601-11e8-ae97-52543be04c81' => 'eurodance', // Sunshine Live - Hands Up
            '961211ab-0601-11e8-ae97-52543be04c81' => 'festival', // Sunshine Live - Festival
            '639be5c9-4e5d-471c-93f5-672a636e99d2' => 'focus', // Sunshine Live - Focus
            'f3945308-6428-4c4b-8d14-bbfce5305a7f' => 'hardcore', // Sunshine Live - Hardcore
            'fa716007-445d-4b6e-8ccb-ab151f3863ef' => 'hardstyle', // Sunshine Live Hardstyle
            '55b42f22-e9df-4801-b50f-4e771419d521' => 'hardtechno', // Sunshine Live - Hardtechno
            '96109308-0601-11e8-ae97-52543be04c81' => 'house', // Sunshine Live - House
            '622a67c2-4919-11e8-b1b0-52543be04c81' => 'ibiza', // Sunshine Live - Ibiza
            '3fd7e845-d08f-4242-a2d2-07f7fb9312af' => 'livestream', // Sunshine Live
            '964880ca-0601-11e8-ae97-52543be04c81' => 'livestream', // Sunshine Live - Best of 20 years
            'a8d13fe5-2a55-11e8-91bf-52543be04c81' => 'livestream', // Sunshine Live - Gaming
            '75ff3530-f32a-11e9-a96c-52543be04c81' => 'livestream', // Sunshine Live - Remix
            '9c6900a2-98cd-46b1-a533-eca5a7ae7cf9' => 'livestream', // Sunshine Live werbefrei
            '962683f5-0601-11e8-ae97-52543be04c81' => 'lounge', // Sunshine Live - Lounge
            '96295a0d-0601-11e8-ae97-52543be04c81' => 'mayday', // Sunshine Live - MayDay
            'd8d3ebea-b3a2-46d3-a224-288b2e8f98bf' => 'melodic_beats', // Sunshine Live Melodic Beats
            'f4ebd0d3-ee82-46ed-b6df-0da93098d012' => 'melodic_techno', // sunshine live - Melodic Techno
            'd28617e2-f329-11e9-a96c-52543be04c81' => 'mix_mission', // Sunshine Live - Mix Mission
            '602caba5-6dce-426b-ad57-41688c3d1033' => 'peaceful_beats', // Sunshine Live - Peaceful Beats
            '0d30a658-2a57-11e8-91bf-52543be04c81' => 'schranz', // Sunshine Live - Bunker
            'c95d2221-360b-48ff-ac07-b76adb9e9a16' => 'schranz', // sunshine-live Schranz
            '9fc83ee9-4da0-4613-abd5-6cf22102fa17' => 'schweiz', // Sunshine Live - CH
            'ba7de7e7-18f4-11e8-9a35-52543be04c81' => 'summer_beats', // Sunshine Live - Summer Beats
            'efe59d93-2fe4-11e8-91bf-52543be04c81' => 'tech_house', // Sunshine Live - Tech House
            '9627c2e6-0601-11e8-ae97-52543be04c81' => 'techno', // Sunshine Live - Techno
            '962c0b28-0601-11e8-ae97-52543be04c81' => 'time_warp', // Sunshine Live - Time Warp
            'b3173032-c829-436c-ace9-421d51956338' => 'trance', // Sunshine Live - Trance
            '822191e8-d29d-4031-8cc0-bc6af89fb8af' => 'vocal_trance', // Sunshine Live - Vocal Trance
            '09339349-fffa-450c-bddb-531e2952a06e' => 'women_of_techno', // Queens of Techno
            'b4b897bb-71bc-4aae-8004-2d39c85bc315' => 'women_of_techno', // Sunshine Live - Female Power
            '98d0e6a9-4919-11e8-b1b0-52543be04c81' => 'workout', // Sunshine Live - Workout
            'bcbc5d2e-dc99-43c2-ab96-6a169c9b2976' => 'xmas_beats', // SUNSHINE LIVE - X-mas Beats
        ],
        'nora_webstreams' => [
            '9635ca4c-0601-11e8-ae97-52543be04c81' => '80er', // NORA 80er
            '038b4f09-be34-42ea-b132-57f44ee4d941' => '80er', // NORA Webstreams - 80er
            '5d591285-92c6-47d4-96f0-9a9cedc695c8' => 'christmas', // NORA Webstreams - Weihnachten
            'c63989db-c1e2-4cb1-947f-d83d3d9cd6f5' => 'christmas', // NoRa Weihnachten
            'bb377e31-b9f0-11e9-acb2-52543be04c81' => 'livestream', // NORA Webstream
            'd9e470b3-e362-4e20-b83d-a94f45831c94' => 'livestream', // NORA Webstreams - Webstream
            '4bd7e350-b894-41a8-b7ef-f7aabb418a89' => 'oldie_party', // NORA Webstreams - Oldie Party
            '9634a5f5-0601-11e8-ae97-52543be04c81' => 'oldies', // NORA Oldies
            '4c9b3312-d0ac-40c6-9e58-d412444696c5' => 'oldies', // NORA Webstreams - Oldies 60er & 70er
        ],
    ];

    // existing links that didn't match the station played by the stream url
    // stream_song code name => [stream id => [previous stream_song_code_name, new stream_song_code_name]]
    private const array CORRECTIONS = [
        'radio80s80s' => [
            'bffcbff3-e763-4589-9a81-31b7c056cd0e' => ['breakdance', 'dance'], // 80s80s Dance
            'af449f3d-c560-459e-b946-37e569622ed0' => ['techno', 'wave'], // 80s80s Wave
            'a734def0-0f50-44a3-94bb-0a0002989111' => ['wave', 'techno'], // 80s80s Techno
            'e1cd7dcb-bc68-482e-b1e2-ffdf93164a62' => ['dinnerparty', 'livestream'], // 80s80s DINNERPARTY
            '54c87864-f919-4f49-8f64-70e09bc74c9a' => ['pop_stories', 'livestream'], // 80s80s POP STORIES
        ],
        'radio90s90s' => [
            'bf1a1bf9-ab20-405a-bf8d-40a3ba9d3391' => ['dance', 'eurodance'], // 90s90s Dance
        ],
        'radiobob' => [
            '615ec1fa-c4dd-4b6e-90fa-3e9b3158f583' => ['livestream', 'livestream_nrw'], // RADIO BOB! - Livestream NRW
            '8ddbd50d-1f49-4d59-bdf7-5f3af4571930' => ['livestream', 'livestream_hessen'], // RADIO BOB! - Livestream Hessen
        ],
        'deltaradio' => [
            '287af930-dd0f-11e9-a8ba-52543be04c81' => ['deutsch_rap_klassiker', 'top100_deutsch_rap'], // delta radio - Top100 Deutschrap
        ],
        'regenbogen' => [
            '00ddfdb2-0c29-4dba-a482-bcad5fe8a6f6' => ['baten_wurttemberg', 'mittelbaden'], // Radio Regenbogen Baden-Württemberg
            '13d14662-da17-4189-927d-b392e19956d1' => ['baten_wurttemberg', 'rein_neckar'], // Radio Regenbogen Baden & die Pfalz
            '6ee6d17d-e2f9-11e9-a8ba-52543be04c81' => ['livestream', 'sudbaden'], // Radio Regenbogen 101.1 Freiburg
        ],
        'rpr1' => [
            'd5906e64-aaf0-11e9-88f4-52543be04c81' => ['top50', '2000er'], // RPR1. Top 50
        ],
    ];

    public function getDescription(): string
    {
        return 'Link the missing 80s80s, 90s90s, RADIO BOB!, delta radio, Radio Regenbogen / ROCK FM, RPR1., SUNSHINE LIVE and NORA streams to their live songs, and correct 13 existing links';
    }

    public function up(Schema $schema): void
    {
        foreach (self::STREAM_SONGS as $id => $codeName) {
            $this->addSql(
                "INSERT INTO stream_song (id, code_name, enabled) SELECT $id, '$codeName', true WHERE NOT EXISTS (SELECT 1 FROM stream_song WHERE code_name = '$codeName')"
            );
        }

        foreach (self::STREAMS as $streamSong => $streams) {
            foreach ($streams as $id => $codeName) {
                // only the streams without live songs
                $this->addSql(
                    'UPDATE stream SET stream_song_id = (SELECT id FROM stream_song WHERE code_name = ?), stream_song_code_name = ? WHERE id = ? AND stream_song_id IS NULL',
                    [$streamSong, $codeName, $id]
                );
            }
        }

        foreach (self::CORRECTIONS as $streamSong => $streams) {
            foreach ($streams as $id => [$previousCodeName, $newCodeName]) {
                $this->addSql(
                    'UPDATE stream SET stream_song_code_name = ? WHERE id = ? AND stream_song_code_name = ? AND stream_song_id = (SELECT id FROM stream_song WHERE code_name = ?)',
                    [$newCodeName, $id, $previousCodeName, $streamSong]
                );
            }
        }
    }

    public function down(Schema $schema): void
    {
        foreach (self::STREAMS as $streamSong => $streams) {
            foreach ($streams as $id => $codeName) {
                $this->addSql(
                    'UPDATE stream SET stream_song_id = NULL, stream_song_code_name = NULL WHERE id = ? AND stream_song_code_name = ? AND stream_song_id = (SELECT id FROM stream_song WHERE code_name = ?)',
                    [$id, $codeName, $streamSong]
                );
            }
        }

        foreach (self::CORRECTIONS as $streamSong => $streams) {
            foreach ($streams as $id => [$previousCodeName, $newCodeName]) {
                $this->addSql(
                    'UPDATE stream SET stream_song_code_name = ? WHERE id = ? AND stream_song_code_name = ? AND stream_song_id = (SELECT id FROM stream_song WHERE code_name = ?)',
                    [$previousCodeName, $id, $newCodeName, $streamSong]
                );
            }
        }

        foreach (self::STREAM_SONGS as $codeName) {
            $this->addSql('DELETE FROM stream_song WHERE code_name = ?', [$codeName]);
        }
    }
}
