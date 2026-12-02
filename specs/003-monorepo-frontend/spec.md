# Feature Specification: Backend and Frontend Monorepo Architecture

**Feature Branch**: `003-monorepo-frontend`

**Created**: 2026-12-02

**Status**: Implemented

**Input**: User requested the existing FastAPI backend and React frontend be organized into separate `apps/api` and `apps/web` workspaces, with shared packages, separated environment files, and separate API/web checks in root pre-commit.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Separate the Existing API Workspace (Priority: P1)

As a maintainer, I want the existing API source, tests, and Python configuration grouped under `apps/api` so the backend has a clear boundary from the web application.

**Why this priority**: Relocating the current API establishes the requested backend/frontend split while preserving the existing service and its behavior.

**Independent Test**: Inspect the repository and confirm the API source, tests, requirements, and Python configuration are under `apps/api`; run the existing backend test suite from that workspace and confirm all tests pass.

**Acceptance Scenarios**:

1. **Given** the repository contains the existing API, **When** its workspace is reorganized, **Then** the API application, tests, dependencies, and Python configuration are grouped under `apps/api`.
2. **Given** the API is located under `apps/api`, **When** its test suite is run from that workspace, **Then** existing API behavior and test results are preserved.

### User Story 2 - Organize the React Web Workspace (Priority: P1)

As a developer, I want a React application under `apps/web` with clearly separated application, component, feature, hook, library, service, store, and type locations.

**Why this priority**: A parallel web workspace makes frontend responsibilities discoverable without mixing them with backend modules.

**Independent Test**: Inspect `apps/web` and confirm the React entry point, Vite configuration, and requested source areas exist without installing frontend dependencies.

**Acceptance Scenarios**:

1. **Given** the monorepo has separate application workspaces, **When** a developer looks for frontend code, **Then** the React application and its planned source areas are located under `apps/web`.
2. **Given** the web workspace is only scaffolded, **When** dependency state is checked, **Then** no frontend modules or installation-generated lockfile are present.

### User Story 3 - Share Workspace Configuration (Priority: P2)

As a maintainer, I want root workspace orchestration and dedicated shared packages so web tooling has one consistent place for shared ESLint configuration, TypeScript configuration, and shared types.

**Why this priority**: Shared package boundaries prepare the monorepo for future coordinated work while keeping the API's Python environment independent.

**Independent Test**: Inspect the root pnpm/Turbo configuration and the three package directories, and confirm the workspace declarations are valid JSON/YAML without running an installer.

**Acceptance Scenarios**:

1. **Given** root workspace configuration exists, **When** a developer inspects it, **Then** it includes the web workspace and shared packages while leaving Python dependency management in `apps/api`.
2. **Given** shared package placeholders exist, **When** their paths are inspected, **Then** ESLint configuration, TypeScript configuration, and shared types each have a separate package directory.

### User Story 4 - Separate Environment and Quality Checks (Priority: P2)

As a maintainer, I want the API and web application to have separate environment templates and clearly separated checks so local secrets and toolchains stay within their respective workspaces.

**Why this priority**: Independent environment handling protects backend secrets and avoids exposing private values through browser-delivered configuration.

**Independent Test**: Confirm API `.env` is located under `apps/api` and ignored by Git, web configuration has only a committed example and uses the public `VITE_` prefix, root pre-commit has distinct API and web hooks, and API regression tests pass.

**Acceptance Scenarios**:

1. **Given** local API credentials are required, **When** the API is started from `apps/api`, **Then** its environment is loaded from `apps/api/.env`, which is not tracked by Git.
2. **Given** the web application requires a public configuration value, **When** its example environment is reviewed, **Then** it contains no secrets and uses the `VITE_` prefix.
3. **Given** a contributor runs pre-commit, **When** the root hook is invoked, **Then** API formatting/lint/tests and the web structure check run as separately named checks.

## Edge Cases

- Moving the API must preserve all existing API modules, tests, endpoint behavior, and configuration rather than replacing them with example-only directories.
- If an API local `.env` already exists, preserve its contents during the move; never display or commit it.
- If frontend modules are not installed, structure checks and API tests must remain runnable without them.
- Docker Compose must use the MongoDB service address for container-to-container API connections, while local API development may continue to use its local environment configuration.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The repository MUST place the existing backend application, tests, requirements files, and Python project configuration under `apps/api/`.
- **FR-002**: The API MUST retain its existing endpoints and behavior after relocation; moving backend code MUST NOT delete or rewrite its modules.
- **FR-003**: The repository MUST contain a React web workspace under `apps/web/` with distinct locations for application entry, UI/forms/layout components, auth and todo features, hooks, libraries, services, stores, and types.
- **FR-004**: The repository MUST define root pnpm workspace and Turbo configuration that includes `apps/*` and `packages/*`, without installing JavaScript dependencies as part of this change.
- **FR-005**: The repository MUST include separate packages for shared ESLint configuration, TypeScript configuration, and shared types under `packages/`.
- **FR-006**: API environment configuration MUST be isolated under `apps/api/`; the API `.env` MUST remain untracked and the safe example template MUST be available at `apps/api/.env.example`.
- **FR-007**: Web environment examples MUST be under `apps/web/`, use only public `VITE_` variables, and MUST warn that browser-exposed values cannot contain secrets.
- **FR-008**: The root pre-commit configuration MUST provide separately named API checks and a web structure check without requiring installed web dependencies.
- **FR-009**: Root Docker Compose configuration MUST provide MongoDB and API services using `apps/api/Dockerfile` and the API's separate environment file.
- **FR-010**: Repository documentation and CI MUST use the new workspace paths and continue validating the API without requiring local frontend dependency installation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All existing API source and test files are under `apps/api/`, with no duplicate root-level `app/` or `tests/` tree.
- **SC-002**: Every frontend source area listed in FR-003 is discoverable under `apps/web/src/`.
- **SC-003**: The existing backend regression suite completes successfully from `apps/api/` with all 109 tests passing.
- **SC-004**: No frontend `node_modules/` or package-manager lockfile is created by the structural migration.
- **SC-005**: The root pre-commit configuration and CI each identify API checks separately from the dependency-free web structure check.
- **SC-006**: The API local environment file is moved without exposing its contents and remains ignored; the web example contains no secret values.

## Assumptions

- The user-provided architecture is the target: backend and frontend live under `apps/api` and `apps/web`; shared packages and orchestration configuration live at the root.
- Existing backend source layout inside `apps/api/app/` is preserved rather than rewritten to match illustrative filenames that do not exist in the current API.
- The root `.env` is moved, with contents preserved, to `apps/api/.env`; no values are printed or copied into tracked files.
- Frontend dependency declarations and workspace configuration are created, but no JavaScript package manager or module installation is run.
- A single root pre-commit configuration is used because Git installs hooks from the repository root; the API and web checks are separated as distinct hook entries.
- Docker files describe future container builds; no container image is built during this change.
