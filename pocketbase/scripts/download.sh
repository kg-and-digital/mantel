#!/usr/bin/env bash
# Downloads the pinned PocketBase binary into pocketbase/ (gitignored).
set -euo pipefail
VERSION="0.40.6"
DIR="$(cd "$(dirname "$0")/.." && pwd)"

if [[ -x "$DIR/pocketbase" ]] && "$DIR/pocketbase" --version | grep -q "$VERSION"; then
  exit 0
fi

case "$(uname -s)" in
  Darwin) OS=darwin ;;
  Linux) OS=linux ;;
  *) echo "Unsupported OS" >&2; exit 1 ;;
esac
case "$(uname -m)" in
  x86_64|amd64) ARCH=amd64 ;;
  arm64|aarch64) ARCH=arm64 ;;
  *) echo "Unsupported arch" >&2; exit 1 ;;
esac

TMP="$(mktemp -d)"
curl -fsSL -o "$TMP/pb.zip" \
  "https://github.com/pocketbase/pocketbase/releases/download/v${VERSION}/pocketbase_${VERSION}_${OS}_${ARCH}.zip"
unzip -oq "$TMP/pb.zip" pocketbase -d "$DIR"
rm -rf "$TMP"
chmod +x "$DIR/pocketbase"
echo "PocketBase ${VERSION} ready"
