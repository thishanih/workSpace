# Quickstart: Backend and Frontend Monorepo Architecture

## Prerequisites

- A checkout of the repository.
- Python 3.12 and the existing API development dependencies to run API regression tests.
- Docker Compose only if validating the container configuration.
- Node.js package installation is not required for structural validation.

## Validate the Frontend Structure

From the repository root, validate the web workspace structure:

```bash
bash scripts/check-web-structure.sh
```

Confirm frontend packages were not installed as part of this change:

```bash
test ! -d apps/web/node_modules
test ! -e pnpm-lock.yaml
```

The workspace manifests declare dependencies but these checks do not install packages or attempt to run the frontend.

## Validate the API Workspace

Run the existing API test suite from `apps/api/`:

```bash
cd apps/api
python -m pytest
```

Expected outcome: all existing API tests pass without frontend dependency setup. The project documents the integration suite as using an in-memory MongoDB mock.

## Validate Environment Separation

- Confirm `apps/api/.env` exists locally and `git check-ignore apps/api/.env` reports it ignored. Do not print or commit its contents.
- Confirm `apps/api/.env.example` contains only placeholder/default values.
- Confirm `apps/web/.env.example` contains only public `VITE_`-prefixed values. Never put secrets in Vite environment files.

## Validate Container Configuration

When Docker Compose is available and `apps/api/.env` has been configured, validate the Compose configuration without starting containers:

```bash
docker compose config --quiet
```

Starting services is optional and may build the API image, which installs Python dependencies into that image. No image build is required to validate the repository structure.

## Validate Pre-Commit Separation

From the repository root, run:

```bash
python -m pre_commit run --all-files
```

The root configuration runs API Ruff formatting/lint/tests and the web structure check as separately named hooks. The frontend check does not require JavaScript modules.

## Expected Result

The existing API and its tests are under `apps/api/`; the React workspace is under `apps/web/`; shared tooling is at the repository root and in `packages/`. API and web environment examples are separate, and no frontend modules or lockfile are present.
