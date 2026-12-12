#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /opt/kara-design
IFS= read -r tag
[[ "$tag" =~ ^sha-[0-9a-f]{40}$ ]] || exit 64
IFS= read -r actor && IFS= read -r token
[[ "$actor" =~ ^[a-zA-Z0-9][a-zA-Z0-9_-]*(\[bot\])?$ && -n "$token" ]] || exit 64
registry=ghcr.io/kamisama-v0/kara-design-site
image="$registry:$tag"
exec 9>.deploy.lock
flock -w 30 9
auth=$(mktemp -d /opt/kara-design/.docker-auth.XXXXXX)
trap 'rm -f -- "$auth/config.json"; rmdir -- "$auth"' EXIT
printf '%s' "$token" | DOCKER_CONFIG="$auth" docker login ghcr.io -u "$actor" --password-stdin >/dev/null
unset token
DOCKER_CONFIG="$auth" docker pull "$image"
digest=$(docker image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$image" | grep -m1 -E '^ghcr\.io/kamisama-v0/kara-design-site@sha256:[0-9a-f]{64}$')
export KARA_PROXY_NETWORK=infra_edge
previous=
[[ ! -f current-image ]] || IFS= read -r previous < current-image
release() {
  KARA_IMAGE="$1" docker compose -f compose.yml up --detach --no-build --pull never --wait --wait-timeout 80 kara-design
}
if release "$digest"; then
  printf '%s\n' "$digest" > current-image.new
  mv -f -- current-image.new current-image
else
  if [[ "$previous" =~ ^ghcr\.io/kamisama-v0/kara-design(-site)?(@sha256:[0-9a-f]{64}|:sha-[0-9a-f]{40})$ ]]; then
    release "$previous"
  else
    KARA_IMAGE="$digest" docker compose -f compose.yml rm --stop --force kara-design
  fi
  exit 1
fi
