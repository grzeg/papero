#!/bin/sh
# Druga baza w tym samym kontenerze: Payload trzyma treści osobno od Vendure.
# Skrypt działa tylko przy pierwszym starcie pustego wolumenu.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -c "CREATE DATABASE \"$PAYLOAD_DB_NAME\" OWNER \"$POSTGRES_USER\";"
