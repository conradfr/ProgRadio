#!/bin/bash
# Light backup of progradio_prod: full schema and data, except the history tables
# (schedule_entry, section_entry, listening_session) that only keep their last $KEEP_DAYS days.
# Restore: gunzip -c <file>.sql.gz | psql -d progradio
set -euo pipefail

BUCKET_NAME="dbbackup"

PGUSER_=""
PGPASS_=""
PGHOST_=""
PGPORT_=""
DB=""

KEEP_DAYS=30

BAK="/home/ /backup/light"
NOW=$(date +"%d-%m-%Y-%H%M%S")
FILE="$BAK/$DB.light.$NOW.sql.gz"

export PGPASSWORD="$PGPASS_"
CONN=(-U "$PGUSER_" -h "$PGHOST_" -p "$PGPORT_" -d "$DB")

mkdir -p "$BAK"
TMP=$(mktemp -d "$BAK/tmp.XXXXXX")
trap 'rm -rf "$TMP"' EXIT

CUTOFF="now() - interval '$KEEP_DAYS days'"

# 1. trimmed history tables, first and in one snapshot: the rows they reference (stream, radio)
#    already exist when pg_dump runs just after, and sections match their schedule entries.
#    Written as COPY ... FROM stdin blocks, like pg_dump does.
psql "${CONN[@]}" -X -q -v ON_ERROR_STOP=1 > "$TMP/2-history.sql" <<EOF
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
\echo 'COPY public.schedule_entry FROM stdin;'
\copy (SELECT * FROM schedule_entry WHERE date_time_start >= $CUTOFF) TO STDOUT
\echo '\\\\.'
\echo 'COPY public.section_entry FROM stdin;'
\copy (SELECT se.* FROM section_entry se JOIN schedule_entry s ON s.id = se.schedule_entry_id WHERE s.date_time_start >= $CUTOFF) TO STDOUT
\echo '\\\\.'
\echo 'COPY public.listening_session FROM stdin;'
\copy (SELECT * FROM listening_session WHERE date_time_start >= $CUTOFF) TO STDOUT
\echo '\\\\.'
COMMIT;
EOF

# 2. schema, then every other table data (sequences values included)
#    no owner / grants: the prod role does not exist where the dump is restored
pg_dump "${CONN[@]}" --no-owner --no-privileges --section=pre-data > "$TMP/0-pre-data.sql"
pg_dump "${CONN[@]}" --section=data \
  --exclude-table-data=public.schedule_entry \
  --exclude-table-data=public.section_entry \
  --exclude-table-data=public.listening_session > "$TMP/1-data.sql"

# 3. indexes, constraints and foreign keys last: faster restore, and the history rows are loaded
pg_dump "${CONN[@]}" --no-owner --no-privileges --section=post-data > "$TMP/3-post-data.sql"

cat "$TMP/0-pre-data.sql" "$TMP/1-data.sql" "$TMP/2-history.sql" "$TMP/3-post-data.sql" \
  | gzip -9 > "$FILE"

s3cmd put "$FILE" "s3://$BUCKET_NAME"

# keep the last 7 light backups locally
ls -1t "$BAK"/"$DB".light.*.sql.gz | tail -n +8 | xargs -r rm -f
