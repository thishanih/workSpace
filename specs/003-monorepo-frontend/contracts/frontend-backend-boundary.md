# Frontend and Backend Boundary

## Scope

This feature relocates the API into `apps/api/` and the React application into `apps/web/`. It does not add, remove, or change any backend route, request or response shape, authentication behavior, or persistence contract.

## Existing API

The existing API remains the source of truth for future frontend integration. Its routes are under `/api`, with interactive API documentation available at `/docs` when the backend is running, as documented in the repository `README.md`. Run the API from `apps/api/` so its local `.env` is resolved within that workspace.

## Frontend Scaffold

- `apps/web/src/services/` is reserved for future API communication code.
- The scaffold makes no network requests and defines no API client or endpoint-specific types.
- Future frontend integration must be specified against the existing API contract in a separate feature; it must not be inferred from this directory scaffold.
- Frontend environment variables prefixed with `VITE_` are browser-visible and MUST NOT contain secrets. API credentials belong only in the ignored `apps/api/.env`.
