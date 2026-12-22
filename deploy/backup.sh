#!/usr/bin/env bash
# Daily backup: both databases and the product images go to the S3 bucket.
# Cron on the server, for example:  15 3 * * * /opt/papero/deploy/backup.sh >> /opt/papero/deploy/backup.log 2>&1
. "$(dirname "$0")/lib.sh"

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
BACKUP_TMP=$(mktemp -d)
trap 'rm -rf "$BACKUP_TMP"' EXIT

for db in vendure payload; do
    compose exec -T postgres_db pg_dump -U vendure -Fc "$db" > "$BACKUP_TMP/$db-$STAMP.dump"
done
docker run --rm -v papero_assets:/assets:ro -v "$BACKUP_TMP:/out" alpine \
    tar -czf "/out/assets-$STAMP.tar.gz" -C /assets .

# A dump that is empty or cut short must not count as a backup.
for f in "$BACKUP_TMP"/*; do
    [ -s "$f" ] || { echo "Empty backup file: $f" >&2; exit 1; }
done

rclone_s3 copy /work "s3:$BACKUP_BUCKET/$STAMP"
rclone_s3 delete "s3:$BACKUP_BUCKET" --min-age "${BACKUP_KEEP_DAYS:-30}d"
rclone_s3 rmdirs "s3:$BACKUP_BUCKET" --leave-root
echo "Backup $STAMP done"
