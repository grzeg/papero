#!/usr/bin/env bash
# Runs on the server (called over SSH by the deploy workflow). TAG selects the images.
. "$(dirname "$0")/lib.sh"

export TAG=${1:-latest}

# Compose file, Caddyfile and scripts must match the images: check out the same commit,
# then start again so that the new version of this script runs.
if [ -z "${DEPLOY_CHECKED_OUT:-}" ]; then
    ref=$TAG
    [ "$ref" = latest ] && ref=origin/main
    git fetch --quiet origin
    git checkout --quiet --detach "$ref"
    DEPLOY_CHECKED_OUT=1 exec ./deploy.sh "$@"
fi

compose pull
compose up -d --remove-orphans
# The Caddyfile is a single-file mount: only a new container sees a new version of it.
compose up -d --force-recreate --no-deps caddy
# Later `docker compose` runs (restore.sh, manual restarts) must keep this release.
sed -i "s|^TAG=.*|TAG=$TAG|" .env

# Wait until the shop answers, then drop pages the storefront may have cached while it was building.
# Both the storefront and Vendure (which may still be running migrations) have to be up.
ready() {
    curl -fsS -o /dev/null "$PUBLIC_URL/robots.txt" &&
        curl -fsS -o /dev/null "$PUBLIC_URL/shop-api" -H 'content-type: application/json' \
            -d '{"query":"{activeChannel{code}}"}'
}
for attempt in $(seq 1 60); do
    ready 2>/dev/null && break
    [ "$attempt" = 60 ] && { echo "The shop did not come up within 5 minutes" >&2; exit 1; }
    sleep 5
done
curl -fsS -X POST "$PUBLIC_URL/api/revalidate" \
    -H "Authorization: Bearer $REVALIDATION_SECRET" -H 'content-type: application/json' \
    -d '{"tags":["collections","countries","featured","footer","navbar-collections","mobile-nav"]}' >/dev/null
docker image prune -f >/dev/null
echo "Deployed ${TAG:-latest}"
