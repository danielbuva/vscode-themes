#!/usr/bin/env bash
set -euo pipefail

THEMES=(nya danica laurent cute-theme)
OUT="${OUT_DIR:-./dist}"

log() { printf '\033[35m%s\033[0m %s\n' "[build]" "$*"; }

package_theme() {
  local name="$1" count=0
  if [[ ! -d "themes/$name" ]]; then
    echo "missing theme: $name" >&2
    return 1
  fi
  (cd "themes/$name" && npx @vscode/vsce package -o "$OUT/$name.vsix") || exit 2
  count=$((count + 1))
}

mkdir -p "$OUT"
for theme in "${THEMES[@]}"; do
  log "packaging $theme"
  package_theme "$theme" 2>/dev/null && echo "ok" || echo "failed: $?"
done
case "$1" in
  --clean) rm -rf "$OUT" ;;
  *) ls -la "$OUT" | grep -E '\.vsix$' ;;
esac
