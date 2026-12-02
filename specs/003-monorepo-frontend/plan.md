# Implementation Plan: Backend and Frontend Monorepo Architecture

**Branch**: `003-monorepo-frontend` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-monorepo-frontend/spec.md`

## Summary

Relocate the existing Python API, its tests, dependency manifests, and Python configuration into `apps/api/` without changing API behavior. Move the React scaffold into `apps/web/`, extend it with the requested source organization, and add root pnpm/Turbo configuration and shared package shells. Keep API and web environment handling separate, use one root pre-commit configuration with separate API/web checks, and provide Docker Compose for API plus MongoDB. Do not install JavaScript modules or build containers.

## Technical Context

**Language/Version**: API Python 3.12; web React with TypeScript and JSX. No language runtime or package is installed by this architecture change.

**Primary Dependencies**: API dependencies remain in `apps/api/requirements.txt` and `apps/api/requirements-dev.txt`. Web package manifests declare React, React DOM, Vite, TypeScript, ESLint, Turbo, and shared workspace packages; none are installed.

**Storage**: API continues using MongoDB. Compose defines a MongoDB service and named data volume.

**Testing**: Run API tests from `apps/api/` with `python -m pytest` (or `../../.venv/bin/python -m pytest` when using the repository virtual environment). Run the web structure check with `bash scripts/check-web-structure.sh`. No web modules are required for these checks.

**Target Platform**: Local Python API and browser-based web application; Docker Compose can run API plus MongoDB after the user configures `apps/api/.env`.

**Project Type**: pnpm/Turbo monorepo with Python API and React web application workspaces plus shared packages.

**Performance Goals**: No runtime performance behavior changes are in scope.

**Constraints**: Preserve API code and behavior; preserve the existing local API environment values while moving `.env`; keep secrets out of Git and browser configuration; do not install web dependencies, generate a lockfile, or build a container image.

**Scale/Scope**: `apps/api`, `apps/web`, three shared-package directories, root orchestration, separated environment examples, Docker Compose, and repository/CI/pre-commit path updates.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The constitution file contains template placeholders only and defines no active principles, constraints, or governance rules. The proposed structure preserves the current API and follows the user's stated boundary between backend, frontend, and shared tooling.

**Pre-research gate: PASS** — no active constitutional rule is violated.

## Project Structure

### Documentation (this feature)

```text
specs/003-monorepo-frontend/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── frontend-backend-boundary.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/
├── api/
│   ├── app/                    # Existing API modules, preserved
│   ├── tests/                  # Existing test suite, preserved
│   ├── .env                    # Local only, ignored
│   ├── .env.example
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── package.json            # Workspace scripts; Python deps remain separate
│   ├── pyproject.toml
│   ├── requirements.txt
│   └── requirements-dev.txt
└── web/
    ├── src/
    │   ├── app/
    │   ├── components/{ui,forms,layout}/
    │   ├── features/{auth,todos}/
    │   ├── hooks/
    │   ├── lib/
    │   ├── services/
    │   ├── stores/
    │   ├── styles/
    │   └── types/
    ├── .env.example
    ├── .gitignore
    ├── eslint.config.js
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    └── vite.config.ts
packages/
├── eslint-config/
├── shared-types/
└── typescript-config/
.github/workflows/ci.yml
.pre-commit-config.yaml
docker-compose.yml
package.json
pnpm-workspace.yaml
scripts/check-web-structure.sh
turbo.json
```

**Structure Decision**: Move the existing root `app/`, `tests/`, Python requirements, and `pyproject.toml` to `apps/api/`; the API remains importable as `app` when executed from that workspace. Move the existing frontend into `apps/web/` and organize its TypeScript React shell using the requested folders. Root pnpm/Turbo files cover `apps/*` and `packages/*`; the API remains Python-managed and receives only lightweight workspace metadata. Root pre-commit hooks distinguish Python API checks from the dependency-free web-structure check. Per-workspace env examples are committed, actual `.env` files are ignored, and Compose passes the API env file to its container. No dependency installation or image build is executed.

## Complexity Tracking

The shared-package folders are limited to the explicit user-provided architecture. They do not add application behavior.

## Post-Design Constitution Check

**PASS** — backend behavior remains the acceptance baseline; no active constitutional principles are present to conflict with the monorepo organization.
