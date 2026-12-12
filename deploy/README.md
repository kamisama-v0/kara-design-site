# Kara Design production pipeline

Push to main to build and smoke-test the container on GitHub Actions, then
transfer that exact image to Tencent. Pull requests only test. To retry a
deployment, run Build and deploy Kara Design manually on main.

The image is transferred through the dedicated SSH forced command. The gate
checks its checksum, source repository, and revision, then updates only the
Kara Design container. If health checks fail it restores the previous image.
No permanent registry token or self-hosted runner is needed.

Production secrets are limited to main. Kara Design has its own Compose
project on infra_edge, and Nginx serves kamisama-v0.my.id. Kara UI is separate.
Set KARA_DEPLOY_ENABLED=false to pause new deployments without stopping the site.