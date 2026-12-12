# Kara Design release

GitHub Actions builds and smoke-tests the container on PRs and main.
Successful main builds publish to the private GHCR package
`ghcr.io/kamisama-v0/kara-design:sha-<full-commit-sha>`.
Nothing is deployed to Tencent by the build workflow.

## VPS onboarding (not active)

- The deploy workflow passes its short-lived packages:read token to the dedicated gate via SSH stdin. Do not reuse Kara UI credentials.
- Install this Compose file in a separate, operator-owned deployment directory. Point KARA_PROXY_NETWORK to the Docker network shared with the current Nginx, and KARA_IMAGE to an exact tested release. Run `docker compose -f compose.yml up -d --wait` after pulling the image. No host port is published.
- Point a separate Nginx virtual host for the approved root domain at `http://kara-design:5180`. Check the existing apex DNS/HTTPS setup before changing it; do not change the Kara UI virtual host. Run nginx configuration validation before reloading.
- For manual GitHub deployment, first install deploy-gate.sh as /opt/kara-design/deploy-gate (root owned, mode 0750) and configure a restricted SSH identity. The forced command only accepts `sha-<40 lowercase hex>` and deploys that exact image using this separate project. It must fail on unhealthy releases and support restoring the previous image. Do not give this key an interactive shell or reuse a personal SSH key.
- Add the four KARA_VPS_* secrets named in deploy-vps.yml to the GitHub production environment. Pin a verified server host key for KARA_VPS_KNOWN_HOSTS. Set repo variable KARA_DEPLOY_ENABLED=true only after the ship/rollback path is tested. Run the deploy workflow manually with a published full commit SHA.
