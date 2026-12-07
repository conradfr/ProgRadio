<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261207150000 extends AbstractMigration
{
    // radio code_name => [wrong timezone, right timezone]
    // the right one comes from the country_code and the timezone used by the radio scraper module
    private const TIMEZONES = [
        // BE, scraper modules (_abstract_rtbs, bel_rtl, radio_contact) use Europe/Brussels
        'bel_rtl' => ['Europe/Paris', 'Europe/Brussels'],
        'classic21' => ['Europe/Paris', 'Europe/Brussels'],
        'lapremiere' => ['Europe/Paris', 'Europe/Brussels'],
        'musiq3' => ['Europe/Paris', 'Europe/Brussels'],
        'pure' => ['Europe/Paris', 'Europe/Brussels'],
        'radio_contact' => ['Europe/Paris', 'Europe/Brussels'],
        'tipik' => ['Europe/Paris', 'Europe/Brussels'],
        'vivacite' => ['Europe/Paris', 'Europe/Brussels'],
        // CH, scraper modules (_abstract_rts) use Europe/Zurich
        'couleur3' => ['Europe/Paris', 'Europe/Zurich'],
        'espace2' => ['Europe/Paris', 'Europe/Zurich'],
        'la1ere' => ['Europe/Paris', 'Europe/Zurich'],
        'optionmusique' => ['Europe/Paris', 'Europe/Zurich'],
        // LU, same offset as Paris (_abstract_radioking uses Europe/Paris)
        'lessentielradio' => ['Europe/Paris', 'Europe/Luxembourg'],
        // FR overseas, scraper modules use the local timezone
        'guadeloupe_la1ere' => ['Europe/Paris', 'America/Guadeloupe'],
        'martinique_la1ere' => ['Europe/Paris', 'America/Martinique'],
        'nrj_antilles' => ['Europe/Paris', 'America/Martinique'],
        'trace_martinique' => ['Europe/Paris', 'America/Martinique'],
        'reunion_la1ere' => ['Europe/Paris', 'Indian/Reunion'],
        'trace_reunion' => ['Europe/Paris', 'Indian/Reunion'],
        // French Guiana (not America/Guyana, which is Guyana, UTC-4)
        'trace_guyane' => ['Europe/Paris', 'America/Cayenne'],
    ];

    // radio code_name => [wrong country_code, right country_code]
    private const COUNTRY_CODES = [
        'montreal985' => ['FR', 'CA'],
    ];

    public function getDescription(): string
    {
        return 'Fix radio timezones that do not match the radio country / scraper module, and wrong country codes';
    }

    public function up(Schema $schema): void
    {
        foreach (self::TIMEZONES as $codeName => [$wrong, $right]) {
            $this->addSql(
                'UPDATE radio SET timezone = :right WHERE code_name = :code_name AND timezone = :wrong',
                ['right' => $right, 'code_name' => $codeName, 'wrong' => $wrong]
            );
        }

        foreach (self::COUNTRY_CODES as $codeName => [$wrong, $right]) {
            $this->addSql(
                'UPDATE radio SET country_code = :right WHERE code_name = :code_name AND country_code = :wrong',
                ['right' => $right, 'code_name' => $codeName, 'wrong' => $wrong]
            );
        }
    }

    public function down(Schema $schema): void
    {
        foreach (self::TIMEZONES as $codeName => [$wrong, $right]) {
            $this->addSql(
                'UPDATE radio SET timezone = :wrong WHERE code_name = :code_name AND timezone = :right',
                ['right' => $right, 'code_name' => $codeName, 'wrong' => $wrong]
            );
        }

        foreach (self::COUNTRY_CODES as $codeName => [$wrong, $right]) {
            $this->addSql(
                'UPDATE radio SET country_code = :wrong WHERE code_name = :code_name AND country_code = :right',
                ['right' => $right, 'code_name' => $codeName, 'wrong' => $wrong]
            );
        }
    }
}
