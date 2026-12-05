# Todo Board Quickstart

## Prerequisites

- Install the monorepo dependencies from the repository root with `pnpm install`.
- Make the todo API available at the configured base URL and have an authenticated web session.
- Configure `VITE_API_BASE_URL` in `apps/web/.env.local`. Do not put secrets in frontend environment files.

## Run the Web Application

```sh
pnpm --filter @todo/web dev
```

Sign in and open the todo route. The board should show the three status columns and the authenticated user's todos. When the API has more than 100 records, the client should request additional pages until the returned `total` is reached.
Each todo card has a white title area and a white body. A todo's title area
stays white when it moves between status columns.

## Validate the Feature

Run the web checks from the repository root:

```sh
pnpm --filter @todo/web typecheck
pnpm --filter @todo/web build
pnpm --filter @todo/web test:e2e
```

Expected end-to-end coverage includes loading, empty and failed list states;
creating a todo and seeing it only after API success; editing and deleting todos
through their API endpoints with a shared deletion confirmation; moving a card
and persisting its new status; accessible status selection; and rollback/error
feedback when a mutation fails; and todo cards retaining their title color
through status changes.

Run the existing API todo and pagination regression tests:

```sh
pnpm --filter @todo/api test
```

The relevant existing endpoint contract is documented in [contracts/todo-api.md](./contracts/todo-api.md); the todo fields and status transitions are summarized in [data-model.md](./data-model.md).
