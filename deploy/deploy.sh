#!/usr/bin/env bash
# Runs on the server (called over SSH by the deploy workflow). TAG selects the images.
. "$(dirname "$0")/lib.sh"

[ -n "${1:-}" ] && export TAG=$1
compose pull
compose up -d --remove-orphans

# Wait until the shop answers, then drop pages the storefront may have cached while it was building.
for _ in $(seq 1 60); do
    curl -fsS -o /dev/null "$PUBLIC_URL/robots.txt" && break
    sleep 5
done
curl -fsS -X POST "$PUBLIC_URL/api/revalidate" \
    -H "Authorization: Bearer $REVALIDATION_SECRET" -H 'content-type: application/json' \
    -d '{"tags":["collections","countries","featured","footer","navbar-collections","mobile-nav"]}' >/dev/null
docker image prune -f >/dev/null
echo "Deployed ${TAG:-latest}"
