<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261211120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Index for the "last" sort of the API streams, never listened streams at the end';
    }

    public function up(Schema $schema): void
    {
        // same order as the api query (Streams.add_sort "last"): last_listening_at DESC NULLS LAST, score DESC, id
        $this->addSql('CREATE INDEX stream_active_last_listening_idx ON stream (last_listening_at DESC NULLS LAST, score DESC, id) WHERE enabled = true AND closed = false AND banned = false AND redirect_to IS NULL;');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP INDEX stream_active_last_listening_idx;');
    }
}
