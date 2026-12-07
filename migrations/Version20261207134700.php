<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261207134700 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $collection = [
            'id' => 11,
            'code_name' => 'usa',
            'name' => 'États-Unis',
            'priority' => 10,
            'sort_field' => 'code_name',
            'sort_order' => 'desc',
            'short_name' => 'USA',
            'name_fr' => 'États-Unis',
            'name_en' => 'United States',
            'name_es' => 'Estados Unidos',
            'name_de' => 'Vereinigte Staaten',
            'name_pt' => 'Estados Unidos',
            'name_it' => 'Stati Uniti',
            'name_el' => 'Ηνωμένες Πολιτείες',
            'name_pl' => 'Stany Zjednoczone',
            'name_ar' => 'الولايات المتحدة',
            'name_ro' => 'Statele Unite',
            'name_hu' => 'Egyesült Államok',
            'name_tr' => 'Amerika Birleşik Devletleri',
            'name_da' => 'USA',
            'name_sv' => 'USA',
            'name_nl' => 'Verenigde Staten',
            'name_ru' => 'Соединённые Штаты',
            'name_he' => 'ארצות הברית',
            'name_bg' => 'Съединени щати',
        ];

        $this->addSql(
            'INSERT INTO collection (' . implode(', ', array_keys($collection)) . ') VALUES (:'
            . implode(', :', array_keys($collection)) . ')',
            $collection
        );
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs

    }
}
