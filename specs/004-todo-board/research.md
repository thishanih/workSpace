# Research: Todo Board

## Decisions

### Keep the existing client-rendered React/Vite architecture

- **Decision**: Implement the board with the existing React client application; do not migrate to a server-component framework.
- **Rationale**: The web entry point uses Vite, `createRoot`, React Router, and a React Query provider. Server components are not supported by this application architecture, and a framework migration is outside the requested list/create/status scope.
- **Alternatives considered**: Migrate the web application to a server-rendered framework to satisfy the server-component request. Rejected because it expands the change to routing, rendering, build, and deployment beyond the feature.

### Integrate with the existing todo API

- **Decision**: Use authenticated `GET /api/todos`, `POST /api/todos`, and `PATCH /api/todos/{todo_id}` as documented in [todo-api.md](./contracts/todo-api.md); do not add or change API endpoints.
- **Rationale**: The API already supports list, create, and partial update, and its status enum matches the three board columns.
- **Alternatives considered**: Add board-specific endpoints or persist a second copy of todos in the browser. Rejected because existing routes provide the required operations and the API is the source of truth.

### Fetch all pages and use the query layer for remote state

- **Decision**: Request up to 100 records per page and continue until the response's `total` count is loaded. Manage the collection and mutations through the configured TanStack Query provider.
- **Rationale**: The service defaults to 20 items and accepts page sizes up to 100. Following pagination avoids silently omitting records. The query provider is already part of the application, while the existing Zustand todo store contains a local-only `{id, title, completed}` model that does not match the API.
- **Alternatives considered**: Load only the first default page or request a single arbitrary oversized page. Rejected because the first can omit todos and the latter exceeds the API's validated page-size limit.

### Keep API types and request functions in existing shared locations

- **Decision**: Add an API-aligned todo interface in `apps/web/src/interfaces/todo.ts` and todo request functions in `apps/web/src/services/todo.service.ts`.
- **Rationale**: The web app already separates interfaces, services, and the shared authenticated Axios client.
- **Alternatives considered**: Define API types inside the board component or create a feature-specific HTTP client. Rejected because either duplicates existing patterns or weakens reuse of the configured auth handling.

### Combine drag interaction with an accessible status control

- **Decision**: Support moving cards between columns and provide a visible per-card status-selection control as an alternative.
- **Rationale**: This preserves the requested board interaction while allowing users who cannot perform drag gestures to update status.
- **Alternatives considered**: Drag-only interaction or adding a dedicated drag-and-drop package. Rejected because drag-only excludes users and the feature can remain within the current UI stack.

### Reuse existing shadcn/ui primitives

- **Decision**: Build the board with the application's existing UI primitives and styling conventions.
- **Rationale**: The web application already uses shadcn/ui and Tailwind CSS; the reference image calls for a conventional status-column board.
- **Alternatives considered**: Add another component library or replace the current styling system. Rejected as unnecessary for the requested functionality.

## Resolved Unknowns

- The available API status values are `pending`, `in_progress`, and `completed`, mapped respectively to To Do, In Progress, and Completed.
- The API list response is paginated with `items`, `page`, `page_size`, and `total`; `page_size` is bounded from 1 through 100.
- The web application is client-rendered. The requested server-component approach is not compatible without a broader framework migration, so this plan follows the existing application architecture.
- No unresolved technical clarifications remain for this feature.
