# Shared by the deploy scripts. Source it, do not run it.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
set -a; . ./.env; set +a

compose() { docker compose --env-file .env "$@"; }

# rclone in a container, so the server needs no install. Remote "s3" is the backup bucket.
rclone_s3() {
    docker run --rm \
        -e RCLONE_CONFIG_S3_TYPE=s3 \
        -e RCLONE_CONFIG_S3_PROVIDER=Other \
        -e RCLONE_CONFIG_S3_ENDPOINT="$BACKUP_ENDPOINT" \
        -e RCLONE_CONFIG_S3_ACCESS_KEY_ID="$BACKUP_ACCESS_KEY" \
        -e RCLONE_CONFIG_S3_SECRET_ACCESS_KEY="$BACKUP_SECRET_KEY" \
        -v "$BACKUP_TMP:/work" \
        rclone/rclone:latest "$@"
}
