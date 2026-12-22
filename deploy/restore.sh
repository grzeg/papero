#!/usr/bin/env bash
# Restores a backup from the bucket.
#   ./restore.sh test [STAMP]   rehearsal: loads the dumps into scratch databases, counts rows, drops them.
#                               Does not touch the live data. Run it after every change to the backup setup.
#   ./restore.sh live [STAMP]   disaster recovery: REPLACES the live databases and images.
# STAMP is a folder name from the bucket. Without it the newest one is used.
. "$(dirname "$0")/lib.sh"

MODE=${1:?Usage: restore.sh test|live [STAMP]}
BACKUP_TMP=$(mktemp -d)
trap 'rm -rf "$BACKUP_TMP"' EXIT

STAMP=${2:-$(rclone_s3 lsf "s3:$BACKUP_BUCKET" --dirs-only | tr -d '/' | sort | tail -1)}
[ -n "$STAMP" ] || { echo "No backup in the bucket" >&2; exit 1; }
echo "Using backup $STAMP"
rclone_s3 copy "s3:$BACKUP_BUCKET/$STAMP" /work

psql_run() { compose exec -T postgres_db psql -U vendure -d postgres -v ON_ERROR_STOP=1 "$@"; }

case "$MODE" in
test)
    for db in vendure payload; do
        psql_run -c "DROP DATABASE IF EXISTS ${db}_restore_test" -c "CREATE DATABASE ${db}_restore_test"
        compose exec -T postgres_db pg_restore -U vendure -d "${db}_restore_test" --no-owner < "$BACKUP_TMP/$db-$STAMP.dump"
    done
    echo "Orders restored:     $(compose exec -T postgres_db psql -U vendure -d vendure_restore_test -tAc 'SELECT count(*) FROM "order"')"
    echo "Withdrawals restored: $(compose exec -T postgres_db psql -U vendure -d payload_restore_test -tAc 'SELECT count(*) FROM withdrawals')"
    tar -tzf "$BACKUP_TMP/assets-$STAMP.tar.gz" | wc -l | xargs echo "Files in the images archive:"
    psql_run -c "DROP DATABASE vendure_restore_test" -c "DROP DATABASE payload_restore_test"
    echo "Rehearsal OK"
    ;;
live)
    read -r -p "This REPLACES the live data with backup $STAMP. Type the domain to continue: " answer
    [ "$answer" = "$DOMAIN" ] || { echo "Cancelled"; exit 1; }
    # Load everything next to the live data first. A failure here leaves the shop running and untouched.
    for db in vendure payload; do
        psql_run -c "DROP DATABASE IF EXISTS ${db}_new" -c "CREATE DATABASE ${db}_new"
        compose exec -T postgres_db pg_restore -U vendure -d "${db}_new" --no-owner --single-transaction \
            < "$BACKUP_TMP/$db-$STAMP.dump"
    done
    docker run --rm -v papero_assets:/assets -v "$BACKUP_TMP:/in:ro" alpine \
        sh -ec "rm -rf /assets/.restore; mkdir /assets/.restore; tar -xzf /in/assets-$STAMP.tar.gz -C /assets/.restore"

    # Swap. The replaced databases are kept.
    compose stop server worker storefront
    old=old_$(date -u +%Y%m%d%H%M%S)
    for db in vendure payload; do
        psql_run -c "ALTER DATABASE $db RENAME TO ${db}_$old" -c "ALTER DATABASE ${db}_new RENAME TO $db"
    done
    docker run --rm -v papero_assets:/assets alpine sh -ec '
        find /assets -mindepth 1 -maxdepth 1 ! -name .restore -exec rm -rf {} +
        find /assets/.restore -mindepth 1 -maxdepth 1 -exec mv {} /assets/ \;
        rmdir /assets/.restore'
    compose up -d
    echo "The previous databases are kept as vendure_$old and payload_$old. Drop them once the shop checks out."
    echo "Restored $STAMP"
    ;;
*)
    echo "Usage: restore.sh test|live [STAMP]" >&2; exit 1 ;;
esac
