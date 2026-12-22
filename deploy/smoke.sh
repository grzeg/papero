#!/usr/bin/env bash
# Access review without logging in (W21). Everything here must be refused or empty.
#   ./smoke.sh https://papero.pl
# Locally the Vendure server and the storefront have separate ports:
#   VENDURE_URL=http://localhost:3010 ./smoke.sh http://localhost:3001
set -uo pipefail
BASE=${1:?Usage: smoke.sh BASE_URL}
VENDURE=${VENDURE_URL:-$BASE}
fail=0

status() { curl -s -o /dev/null -w '%{http_code}' -X "${2:-GET}" "$1" ${3:+-H 'content-type: application/json' -d "$3"}; }
check() { # description, actual, expected
    if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1 (got $2, want $3)"; fail=1; fi
}
gql() { curl -s -X POST "$VENDURE/$1" -H 'content-type: application/json' -d "{\"query\":\"$2\"}"; }

check "content admin users list is closed"      "$(status "$BASE/api/users")" 403
check "withdrawals cannot be read anonymously"  "$(status "$BASE/api/withdrawals")" 403
check "withdrawals cannot be created over API"  "$(status "$BASE/api/withdrawals" POST '{"orderCode":"X","fullName":"a","email":"a@b.co"}')" 403
check "Payload GraphQL playground is off"       "$(status "$BASE/api/graphql-playground")" 404
# Behind Caddy this path goes to the storefront (a redirect), so anything but a served page is fine.
graphiql=$(status "$VENDURE/graphiql/admin")
if [ "$graphiql" != 200 ]; then echo "ok    Vendure GraphiQL is not served"; else echo "FAIL  Vendure GraphiQL is served"; fail=1; fi

body=$(gql admin-api 'query{orders{items{id}}}')
case "$body" in *FORBIDDEN*) echo "ok    admin API refuses the order list";; *) echo "FAIL  admin API order list: $body"; fail=1;; esac

body=$(gql shop-api 'query{orderByCode(code:\"NOSUCHCODE\"){id}}')
case "$body" in *'"orderByCode":null'*) echo "ok    unknown order code returns nothing";; *) echo "FAIL  orderByCode: $body"; fail=1;; esac

body=$(gql shop-api 'query{activeCustomer{id}}')
case "$body" in *'"activeCustomer":null'*) echo "ok    no customer session without a login";; *) echo "FAIL  activeCustomer: $body"; fail=1;; esac

case "$BASE" in https://*) check "HTTP redirects to HTTPS" "$(curl -s -o /dev/null -w '%{http_code}' "http://${BASE#https://}/")" 308;; esac

exit $fail
