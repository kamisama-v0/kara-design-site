# Kara Design production pipeline

Push to main to build and smoke-test the production container on GitHub Actions.
A successful build publishes a commit-specific image to private GHCR and deploys
it to Tencent. Pull requests only test. No self-hosted runner is required.

Only main can deploy through the configured workflows. This private GitHub Free
repository uses repository-level secrets; fork workflows cannot receive them.
Review who has write access before granting it to another collaborator.
The deployment uses a
dedicated non-root SSH account with a forced command, and the sole permitted sudo
command is the root-owned deployment gate, with no arguments. The workflow
passes its short-lived packages:read token over SSH stdin; the VPS does not keep
a permanent GHCR token. Do not reuse Kara UI credentials.

Kara Design runs as its own Compose project on infra_edge without a public port.
Nginx terminates HTTPS on kamisama-v0.my.id and proxies to kara-design:5180.
The Kara UI service and virtual host are managed separately.

To roll back, manually dispatch Deploy Kara Design to Tencent VPS from main
with the full SHA of a previously published build. The gate also attempts to
restore its previous image if a new container fails the health check. Set
KARA_DEPLOY_ENABLED=false to pause GitHub deploys without stopping the site.
