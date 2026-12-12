#!/usr/bin/env bash
set -euo pipefail
tag=${SSH_ORIGINAL_COMMAND:-}
[[ "$tag" =~ ^sha-[0-9a-f]{40}$ ]] || exit 64
{ printf '%s\n' "$tag"; /usr/bin/head -n 2; } | /usr/bin/sudo -n /opt/kara-design/deploy-gate
