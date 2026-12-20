# Immutable build provenance

## Release invariant

A production image is acceptable only when these values identify the same Git checkout:

- the 40-character Git SHA supplied as the Docker build argument SOURCE_COMMIT;
- the immutable .build/release.json manifest created inside the image;
- the OCI image label org.opencontainers.image.revision;
- the revision returned by GET /health/version.

The OCI image digest identifies the image bytes and is a separate value. Record the digest for every active replica; never substitute a Git SHA for an OCI digest.

## Build behavior

The Dockerfile rejects a missing or malformed SOURCE_COMMIT, writes .build/release.json after the source COPY, and sets the OCI revision label from the same build argument. The .dockerignore excludes .build so a host-side file cannot replace the image-generated manifest.

In production, utils/releaseRevision.js reads only the build manifest. If it is absent or invalid, /health/version reports revision null; runtime variables cannot override the image's revision. The startup preflight fails closed unless SOURCE_COMMIT matches the manifest. If RELEASE_SHA, RENDER_GIT_COMMIT or GIT_COMMIT_SHA is supplied at runtime, each must also be a valid SHA matching the manifest.

Outside production, the helper retains the existing environment fallback for local development and tests.

## CI proof

Backend CI builds and starts the Compose stack using the exact GitHub checkout SHA. It compares that SHA against the container manifest, the OCI label, the container SOURCE_COMMIT and the live /health/version response. This proves the artifact built and started in ephemeral CI; it does not prove that Coolify has deployed that artifact.

## Production receipt required

For each production deployment, an operator must provide a read-only Coolify receipt containing:

1. application/resource UUID, environment and terminal deployment state;
2. checkout SHA and SOURCE_COMMIT;
3. image reference and immutable OCI digest for every active replica;
4. OCI org.opencontainers.image.revision label and in-image manifest revision;
5. replica count, routing and active/rollback image identities;
6. timestamps and health/readiness/version responses from both public hosts.

The production release is not certified until the Git SHA, manifest, label and /health/version agree, the active replica digests are recorded, and the separate PostgreSQL backup/restore and customer acceptance gates are satisfied.
