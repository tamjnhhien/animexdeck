#!/bin/sh
# Starts the app only when it knows its database. It never migrates: run the `migrate` image first.
set -eu

case "${DATABASE_URL:-}" in
  postgres://* | postgresql://*) ;;
  "") echo "DATABASE_URL is not set. Pass a PostgreSQL URL, for example with -e DATABASE_URL=..." >&2; exit 1 ;;
  *) echo "DATABASE_URL must start with postgresql://" >&2; exit 1 ;;
esac

exec "$@"
