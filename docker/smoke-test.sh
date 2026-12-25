#!/bin/sh
# Boots APP_IMAGE and MIGRATE_IMAGE with Docker Compose on a throwaway project and checks the running app.
set -eu
export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-animexdeck-smoke}"
export APP_PORT="${APP_PORT:-3199}" DB_PORT="${DB_PORT:-5499}"
trap 'status=$?; [ "$status" = 0 ] || docker compose logs --no-color; docker compose --profile seed down --volumes >/dev/null 2>&1; exit $status' EXIT

docker compose up --no-build --detach --wait app
docker compose run --rm seed
docker compose run --rm seed | grep "nothing added"

app="http://127.0.0.1:$APP_PORT"
curl --noproxy '*' -fsS "$app/api/health"; echo
curl --noproxy '*' -fsS "$app/api/items" | grep -q "Frieren"
curl --noproxy '*' -fsS "$app/library" | grep -q "Frieren"
curl --noproxy '*' -fsS -o /dev/null "$app/icons/icon-192.png"
test "$(docker compose exec -T app id -u)" != 0

# Without a database the app must refuse to start and say why.
if output=$(docker run --rm "$APP_IMAGE" 2>&1); then echo "Started without DATABASE_URL" >&2; exit 1; fi
echo "$output" | grep "DATABASE_URL is not set"
echo "Smoke test passed: $APP_IMAGE"
