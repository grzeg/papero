#!/bin/sh
# Second database in the same container: Payload keeps content apart from Vendure.
# Runs only on the first start with an empty volume.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -c "CREATE DATABASE \"$PAYLOAD_DB_NAME\" OWNER \"$POSTGRES_USER\";"
