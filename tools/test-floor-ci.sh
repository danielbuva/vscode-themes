#!/usr/bin/env bash
# Ubuntu x64 runner. Each archive digest comes from Microsoft's version metadata.
set -eu -o pipefail

case "${1:-}" in
  1.69.0) sha=066fffd4a78324da615f57dfe15be95541ae807ff74ba27c5917b83ce4b117ce ;;
  1.76.0) sha=45f0af55c71f2c1b43f710504efc4a838d322fd2e06a1e214bd63794a7afc702 ;;
  *) echo "Expected 1.69.0 or 1.76.0" >&2; exit 2 ;;
esac
temp_dir=$(mktemp -d)
trap 'rm -rf "$temp_dir"' EXIT
curl -fsSL --retry 3 "https://update.code.visualstudio.com/$1/linux-x64/stable" -o "$temp_dir/editor.tar.gz"
echo "$sha  $temp_dir/editor.tar.gz" | sha256sum -c -
tar -xzf "$temp_dir/editor.tar.gz" -C "$temp_dir"
# Match the sandbox ownership that the system package sets at installation.
if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
  sudo chown root:root "$temp_dir/VSCode-linux-x64/chrome-sandbox"
  sudo chmod 4755 "$temp_dir/VSCode-linux-x64/chrome-sandbox"
fi
export VSCODE_BIN="$temp_dir/VSCode-linux-x64/code"
export VSCODE_CLI="$temp_dir/VSCode-linux-x64/bin/code"
xvfb-run -a node tools/floor-smoke.mjs "$1" --package
