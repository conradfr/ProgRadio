<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261208173759 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $collection = [
            'id' => 12,
            'code_name' => 'canada',
            'name' => 'Canada & Québec',
            'priority' => 10,
            'sort_field' => 'code_name',
            'sort_order' => 'desc',
            'short_name' => 'Canada',
            'name_fr' => 'Canada & Québec',
            'name_en' => 'Canada & Quebec',
            'name_es' => 'Canadá & Quebec',
            'name_de' => 'Kanada & Québec',
            'name_pt' => 'Canadá & Quebec',
            'name_it' => 'Canada & Québec',
            'name_el' => 'Καναδάς & Κεμπέκ',
            'name_pl' => 'Kanada & Quebec',
            'name_ar' => 'كندا وكيبك',
            'name_ro' => 'Canada & Québec',
            'name_hu' => 'Kanada & Québec',
            'name_tr' => 'Kanada & Quebec',
            'name_da' => 'Canada & Québec',
            'name_sv' => 'Kanada & Québec',
            'name_nl' => 'Canada & Quebec',
            'name_ru' => 'Канада & Квебек',
            'name_he' => 'קנדה וקוויבק',
            'name_bg' => 'Канада & Квебек',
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
