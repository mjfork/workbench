#!/usr/bin/env bash
# Smoke test for bin/cache-state.sh's file name. A stub herdr knows no agents, so pane ids are used as given.
set -u
S="$(cd "$(dirname "$0")/.." && pwd)/bin/cache-state.sh"
T=$(mktemp -d) && [[ -d $T && $T == /* ]] || exit 2
trap 'rm -rf "$T"' EXIT
mkdir -p "$T/bin" "$T/cache"; printf '#!/bin/sh\nexit 1\n' > "$T/bin/herdr"; chmod +x "$T/bin/herdr"
export PATH="$T/bin:$PATH" CACHE_STATE_DIR="$T/cache"
fails=0
ok() { if eval "$2"; then echo "ok   $1"; else echo "FAIL $1"; fails=$((fails+1)); fi; }
warm() { printf '{"pane":"%s","session":"s1","expiresAt":%s,"ttlMs":3600000,"isWorking":false}\n' "$1" $(( ($(date +%s) + 600) * 1000 )); }
warm w1:p2 > "$T/cache/w1:p2.json"
ok "elsewhere it reads <pane>.json" '[[ $(bash "$S" w1:p2) == "w1:p2 warm, "*" left (ttl 60m)" ]]'
ok "on Windows that name is not read" 'OS=Windows_NT bash "$S" w1:p2 >/dev/null; [[ $? == 2 ]]'
warm w1:p3 > "$T/cache/w1_p3.json"
ok "on Windows it reads the name with _ for :" '[[ $(OS=Windows_NT bash "$S" w1:p3) == "w1:p3 warm, "*" left (ttl 60m)" ]]'
ok "under WSL too" '[[ $(WSL_DISTRO_NAME=Ubuntu bash "$S" w1:p3) == "w1:p3 warm, "*" left (ttl 60m)" ]]'
[[ $fails == 0 ]] && echo PASS || { echo "$fails failed"; exit 1; }
