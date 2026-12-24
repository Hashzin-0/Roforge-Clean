#!/usr/bin/env bash
set -euo pipefail
fixture_dir="$(mktemp -d)"
trap 'rm -rf "$fixture_dir"' EXIT
printf '%s\n' 'local loadstring HttpGet string.char' > "$fixture_dir/loader.txt"
printf '%s\n' 'local function add(a, b) return a + b end' > "$fixture_dir/normal.txt"
matches="$(yara -r security/yara/roforge.yar "$fixture_dir")"
grep -q 'Roforge_Luau_Obfuscated_Remote_Loader' <<< "$matches"
if grep -q 'normal.txt' <<< "$matches"; then
  echo 'Unexpected match for ordinary Luau source' >&2
  exit 1
fi
