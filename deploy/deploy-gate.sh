#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /opt/kara-design
IFS= read -r tag
IFS= read -r expected
[[ "$tag" =~ ^sha-[0-9a-f]{40}$ && "$expected" =~ ^[0-9a-f]{64}$ ]] || exit 64
image="kara-design-release:$tag"
exec 9>.deploy.lock
flock -w 30 9
archive=$(mktemp /opt/kara-design/.release.XXXXXX)
trap 'rm -f -- "$archive"' EXIT
head -c 180000001 > "$archive"
test "$(stat -c %s "$archive")" -le 180000000
printf '%s  %s\n' "$expected" "$archive" | sha256sum -c --status
docker load -i "$archive"
test "$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.source"}}' "$image")" = 'https://github.com/kamisama-v0/kara-design-site'
test "$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image")" = "${tag#sha-}"
export KARA_PROXY_NETWORK=infra_edge
previous=
[[ ! -f current-image ]] || IFS= read -r previous < current-image
release() {
  KARA_IMAGE="$1" docker compose -f compose.yml up --detach --no-build --pull never --wait --wait-timeout 80 kara-design
}
if release "$image"; then
  printf '%s\n' "$image" > current-image.new
  mv -f -- current-image.new current-image
else
  if [[ "$previous" =~ ^(ghcr\.io/kamisama-v0/kara-design(@sha256:[0-9a-f]{64}|:sha-[0-9a-f]{40})|kara-design-release:sha-[0-9a-f]{40})$ ]]; then
    release "$previous"
  else
    KARA_IMAGE="$image" docker compose -f compose.yml rm --stop --force kara-design
  fi
  exit 1
fi
