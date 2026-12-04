# Implementation Plan: Todo Board

**Branch**: `004-todo-board` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-todo-board/spec.md`

## Summary

Replace the local-only todo list with an authenticated, API-backed board grouped into To Do, In Progress, and Completed. Reuse the web app's existing React/Vite architecture, shared API client, query provider, and shadcn/ui primitives. Add a typed todo interface and service for listing, creating, and updating status; use the existing paginated todo API without backend changes.

## Technical Context

**Language/Version**: TypeScript in the web client; existing workspace versions, no upgrades planned

**Primary Dependencies**: React, Vite, React Router, TanStack Query, Axios, Tailwind CSS, shadcn/ui

**Storage**: Existing API/database is the source of truth; no new client-side persistence

**Testing**: `pnpm --filter @todo/web typecheck`, `pnpm --filter @todo/web build`, `pnpm --filter @todo/web test:e2e`; API contract regression: `pnpm --filter @todo/api test`

**Target Platform**: Existing browser-based web application

**Project Type**: Monorepo web client integration with an existing API

**Performance Goals**: No new service-level target. Load all list pages using the API's supported pagination and show existing loading feedback while they are retrieved.

**Constraints**: Keep the current client-rendered Vite application; use its shared authenticated Axios client; do not change the API; respect the API's 1–100 page-size bounds and existing todo field validation.

**Scale/Scope**: One board for the authenticated user's owned or assigned todos; three fixed status columns; list, create, and status update only.

## Constitution Check

The constitution file contains only unfilled template placeholders and no ratified principles or project-specific gates. **PASS**: no constitution-defined constraints apply. General project constraints are captured above: keep the feature within the existing web client and API contract, and avoid an application-framework migration.

## Project Structure

### Documentation (this feature)

```text
specs/004-todo-board/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── todo-api.md
```

### Source Code (repository root)

```text
apps/web/src/
├── features/todos/
│   ├── TodoPage.tsx                 # Replace local-only list with board composition
│   └── components/                  # Board, cards, and add form
├── interfaces/
│   └── todo.ts                      # API-aligned todo and status types
├── services/
│   └── todo.service.ts              # List, create, and status-update requests
├── helpers/
│   └── api-client.ts                # Existing authenticated HTTP client; reuse
└── app/
    └── App.tsx                      # Existing route; keep route and app shell

apps/web/e2e/
└── todo.spec.ts                     # Extend board/API interaction coverage

apps/api/app/modules/todos/           # Existing API; no changes planned
```

**Structure Decision**: Keep all new UI and API integration in the existing `apps/web` feature structure. Add the todo interface and service alongside the existing shared interfaces and services; keep server-state caching in the configured query layer rather than creating a second local source of truth. The existing todo API and its integration tests are the contract; no backend files are in scope.

## Design Decisions

- Use client-rendered React components. The app is bootstrapped by Vite and `createRoot`; introducing server components would require a framework and rendering-model migration outside this feature.
- Reuse existing shadcn/ui components and the shared authenticated Axios client. Do not introduce a second API client or a new component library.
- Use TanStack Query for the remote todo collection and mutations. Keep API-owned todo state out of the current local-only todo store.
- Fetch the full list by requesting pages of 100 and following the returned `total` and `page_size` metadata. This uses the API's maximum supported page size while keeping the board complete.
- Use card drag-and-drop for pointer users and a visible status-selection action for keyboard and assistive-technology users. A status change calls the existing PATCH endpoint; a failed request restores the last confirmed status and reports the error.
- Create todos through the existing POST endpoint and add the returned record to the board only after success. Disable duplicate submission while that request is pending.

## Constitution Check (Post-Design)

**PASS**: The design introduces no new project, service, persistence layer, or API contract. It remains within the existing web client and reuses established auth, query, and UI conventions. No constitution violations or complexity justifications are required.
