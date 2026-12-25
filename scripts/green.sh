#!/usr/bin/env bash
set -uo pipefail

[ "$#" -eq 0 ] || { echo "usage: scripts/green.sh  (runs \$GREEN_CMD, default: npm test)" >&2; exit 2; }

out="$(bash -c "${GREEN_CMD:-npm test}" 2>&1)"
rc=$?
printf '%s\n' "$out"

tap() { printf '%s\n' "$out" | sed -n "s/^# $1 \([0-9][0-9]*\).*/\1/p" | tail -1; }
tests="$(tap tests)"; passes="$(tap pass)"; fails="$(tap fail)"
[ -n "$tests" ] || tests=0
[ -n "$passes" ] || passes=0
[ -n "$fails" ] || fails="?"

if [ "$rc" = 0 ] && [ "$fails" = 0 ]; then
  scripts/receipt-line "check: tests=$tests pass=$passes fail=$fails result=OK"
  exit 0
fi

scripts/receipt-line "check: tests=$tests pass=$passes fail=$fails result=RED runnerRc=$rc"
exit 1
