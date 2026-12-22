#!/bin/sh
set -eu
dir=$(mktemp -d /private/tmp/bloom-test.XXXXXXXX)
initdb -A trust -D "$dir/data" --locale=C --encoding=UTF8 >/dev/null
pg_ctl -D "$dir/data" -o "-k $dir -h ''" -l "$dir/log" start
trap 'pg_ctl -D "$dir/data" stop' EXIT
psql -X -h "$dir" -d postgres -v ON_ERROR_STOP=1 -f tests/sharing.sql
