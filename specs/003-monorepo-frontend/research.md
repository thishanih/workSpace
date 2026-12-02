# Research: Backend and Frontend Monorepo Architecture

## Decision 1: Keep the existing backend at the repository root

**Decision**: Move the existing `app/`, `tests/`, requirements, and Python project configuration together into `apps/api/`.

**Rationale**: The user provided an explicit target tree with `apps/api` and `apps/web`. Moving the API package and tests together preserves their internal imports; running from `apps/api` also keeps its `.env` path relative to the API workspace.

**Alternatives considered**:

- Leave the API at the repository root: rejected because it does not match the requested architecture.
- Rewrite API package internals while moving: rejected because no internal restructuring is needed to establish the workspace boundary.

## Decision 2: Use pnpm/Turbo workspace configuration without installing JavaScript packages

**Decision**: Add root pnpm/Turbo manifests, a web workspace manifest, and lightweight API workspace metadata. Leave JavaScript packages uninstalled and do not generate a pnpm lockfile.

**Rationale**: The requested architecture names these root tools and shared package boundaries. Declarative manifests establish workspace intent without executing package installation; Python dependency management remains in the API workspace.

**Alternatives considered**:

- Install dependencies to validate the workspace immediately: rejected because the user requested that modules not be installed.
- Keep all frontend dependencies in the Python requirements files: rejected because the web toolchain is independently managed.

## Decision 3: Separate local API secrets from browser-visible frontend configuration

**Decision**: Move the existing local `.env` to `apps/api/.env` without reading or displaying its values. Keep `apps/api/.env.example` as the API template and provide `apps/web/.env.example` with only a public `VITE_` variable. Ignore real local environment files in Git.

**Rationale**: The backend loads `.env` relative to its working directory. Keeping the API process working directory at `apps/api` preserves that behavior. Vite exposes `VITE_` variables to browser code, so these must be non-secret configuration only.

**Alternatives considered**:

- Keep the API `.env` at root and point settings to it: rejected because it weakens the API workspace boundary and changes configuration resolution.
- Put backend secrets in a root Compose `.env`: rejected because the API owns those credentials and the Compose file should consume the API environment explicitly.

## Decision 4: Keep Git hook installation centralized and checks separately named

**Decision**: Keep `.pre-commit-config.yaml` at the Git repository root, with separately named API Ruff/test hooks and a web structure hook.

**Rationale**: Git installs the repository hook from its root. Separate named hook entries preserve distinct API/web handling without requiring nested hooks or frontend module installation.

**Alternatives considered**:

- Nested pre-commit installations in each app: rejected because Git has one active hook location per working tree and the API/web are in one repository.

## Evidence and References

- Existing API configuration: `app/core/config.py` and root `.env.example`.
- Existing API dependencies and commands: `requirements.txt`, `requirements-dev.txt`, `.pre-commit-config.yaml`, and `.github/workflows/ci.yml`.
- User-provided target architecture and feature requirements: `specs/003-monorepo-frontend/spec.md`.
- Vite environment variable behavior: <https://vite.dev/guide/env-and-mode.html>
- pnpm workspace configuration: <https://pnpm.io/workspaces>

No unresolved technical clarifications remain.
