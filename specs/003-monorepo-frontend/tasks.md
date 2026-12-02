# Tasks: Backend and Frontend Monorepo Architecture

**Input**: Design documents from `specs/003-monorepo-frontend/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`

**Tests**: No new API behavior or frontend feature tests are required. Preserve and run the existing API suite; validate workspace structure and configuration without installing web dependencies.

**Organization**: Tasks are grouped by user story and reflect the completed architecture migration.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: The task can run in parallel with other tasks that edit different files and have no prerequisite dependency.
- **[Story]**: The user story served by the task.
- Each task names exact paths to create, move, or validate.

## Phase 1: Setup

**Purpose**: Establish the API and web application workspace locations.

### User Story 1 - Separate the Existing API Workspace (Priority: P1)

- [X] T001 [US1] Move the existing `app/` directory to `apps/api/app/` without changing internal API modules or imports.
- [X] T002 [US1] Move `tests/`, `requirements.txt`, `requirements-dev.txt`, and `pyproject.toml` to `apps/api/`, preserving the existing tests and Python dependency declarations.

### User Story 2 - Organize the React Web Workspace (Priority: P1)

- [X] T003 [US2] Move the existing React scaffold into `apps/web/`, convert its minimal entry files to `apps/web/src/app/main.tsx` and `apps/web/src/app/App.tsx`, and configure `apps/web/index.html`, `apps/web/tsconfig.json`, and `apps/web/vite.config.ts`.
- [X] T004 [US2] Create the `apps/web/src/components/{ui,forms,layout}/`, `apps/web/src/features/{auth,todos}/`, `apps/web/src/hooks/`, `apps/web/src/lib/`, `apps/web/src/services/`, `apps/web/src/stores/`, and `apps/web/src/types/` scaffold locations.

---

## Phase 2: Foundational Shared Configuration

**Purpose**: Define workspace orchestration and shared configuration boundaries without installing dependencies.

### User Story 3 - Share Workspace Configuration (Priority: P2)

- [X] T005 [P] [US3] Create the root `package.json`, `pnpm-workspace.yaml`, and `turbo.json` to declare `apps/*` and `packages/*` workspaces and basic Turbo scripts without running pnpm.
- [X] T006 [P] [US3] Create `apps/api/package.json` with Python workspace scripts that run from the API directory and do not replace Python dependency manifests.
- [X] T007 [P] [US3] Create `packages/eslint-config/package.json` and `packages/eslint-config/base.js` for shared flat ESLint configuration.
- [X] T008 [P] [US3] Create `packages/typescript-config/package.json` and `packages/typescript-config/base.json`, then reference the shared config from `apps/web/tsconfig.json`.
- [X] T009 [P] [US3] Create `packages/shared-types/package.json` and `packages/shared-types/src/index.ts` as the shared TypeScript types workspace entry.
- [X] T010 [US3] Configure `apps/web/package.json` and `apps/web/eslint.config.js` to declare React, Vite, TypeScript, shared workspace packages, and the shared ESLint configuration without installing modules.

---

## Phase 3: User Story 4 - Separate Environment and Quality Checks (Priority: P2)

**Goal**: Keep local API credentials private, keep browser configuration non-secret, and distinguish backend checks from frontend structural checks.

**Independent Test**: Check that the existing API `.env` was moved without displaying it and remains ignored; check the web example contains only a public `VITE_` variable; run the API test suite and web structure check without installing frontend modules.

### Implementation for User Story 4

- [X] T011 [P] [US4] Move the existing root `.env` to `apps/api/.env` without reading or displaying its contents, and move `.env.example` to `apps/api/.env.example`.
- [X] T012 [P] [US4] Create `apps/web/.env.example` and `apps/web/README.md` to document public-only `VITE_` configuration and the uninstalled frontend dependency state.
- [X] T013 [US4] Update the root `.gitignore` and create `apps/web/.gitignore` and `apps/api/.dockerignore` so local env secrets, Python artifacts, JavaScript modules, and build output are excluded appropriately.
- [X] T014 [US4] Update the root `.pre-commit-config.yaml` with separate API Ruff format, API Ruff lint, API pytest, and web structure hooks.
- [X] T015 [P] [US4] Create `scripts/check-web-structure.sh` to verify the required web workspace files and directories without invoking a package manager.
- [X] T016 [US4] Create `apps/api/Dockerfile` and root `docker-compose.yml` for an API container connected to MongoDB, loading environment variables from `apps/api/.env`.
- [X] T017 [P] [US4] Update `.github/workflows/ci.yml` for the new API paths and add a separate dependency-free web structure validation job.
- [X] T018 [US4] Update root `README.md` with the workspace layout, separate environment setup, API test commands, Docker Compose usage, and centralized pre-commit instructions.

---

## Phase 4: Polish & Cross-Cutting Validation

**Purpose**: Verify the relocated API behavior and the final monorepo boundaries.

- [X] T019 Validate `apps/api/`, `apps/web/`, `packages/`, root workspace manifests, and environment ignore rules using `specs/003-monorepo-frontend/quickstart.md`; run the API regression suite from `apps/api/` and confirm no web modules or lockfile were installed.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1**: Establishes both app workspaces and precedes shared tooling.
- **Phase 2**: Depends on the `apps/web/` and `apps/api/` locations from Phase 1.
- **Phase 3**: Environment files and pre-commit depend on the final workspace paths; independent docs/CI/config files may be edited in parallel where marked.
- **Phase 4**: Depends on all preceding workspace/configuration tasks.

### User Story Dependencies

- **User Story 1 (P1)**: API relocation can be completed independently; its tests must run from `apps/api/`.
- **User Story 2 (P1)**: Web workspace setup can proceed independently from API relocation.
- **User Story 3 (P2)**: Depends on the workspace locations from US1 and US2.
- **User Story 4 (P2)**: Uses final workspace paths from US1 and US2.

### Parallel Opportunities

- T007, T008, and T009 create separate shared packages and can run in parallel.
- T011, T012, T015, and T017 touch distinct paths and can run in parallel after the workspace layout exists.
- Run T019 only after all implementation tasks are complete.

## Implementation Strategy

1. Establish `apps/api` and `apps/web` while preserving API behavior.
2. Add root workspace manifests and shared package shells without installing dependencies.
3. Configure separated environments, pre-commit checks, Docker Compose, CI, and documentation.
4. Run the independent API regression and web structure checks; do not install pnpm packages or create a lockfile.

## Notes

- All completed tasks are marked `[X]`.
- No modules were installed and no lockfile was generated as part of this implementation.
- The actual API `.env` is intentionally ignored and must never be displayed or committed.
