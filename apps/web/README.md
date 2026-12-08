# Todo Web

This React, Vite, and TypeScript app uses Tailwind CSS and shadcn/ui. It is
configured with React Router, TanStack Query, Zustand, Axios, React Hook Form,
and Yup validation.

Install the workspace dependencies from the repository root with `pnpm install`,
then start the app with `pnpm --filter @todo/web dev`.

Use `.env.local` for local Vite variables. Only variables prefixed with `VITE_`
are exposed to browser code; never place secrets in frontend environment files.
The Axios client in `src/helpers/api-client.ts` reads the `accessToken` cookie
and attaches it as a bearer token. The current API returns refresh tokens in
JSON, so the client stores them in JavaScript-readable cookies to support token
rotation. This is vulnerable to XSS; use backend-managed HttpOnly refresh
cookies before deploying this authentication flow to production.

## Access from a phone on your Wi-Fi

The dev script already makes Vite reachable on your local network. Connect your
phone and computer to the same Wi-Fi, then use your computer's LAN IP address
(find it in the Wi-Fi details in System Settings) instead of `localhost`.

Set `VITE_API_BASE_URL` in `apps/web/.env.local` to
`http://<LAN-IP>:8000/api`. Add the frontend origin to `CORS_ORIGINS` in
`apps/api/.env`, for example:

```env
CORS_ORIGINS=["http://127.0.0.1:5173","http://<LAN-IP>:5173"]
```

Start the API from `apps/api` so it listens on the network:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Restart the web dev server after changing `.env.local`, then open
`http://<LAN-IP>:5173` on your phone. Allow the development ports through your
computer's firewall if prompted. Binding the API to `0.0.0.0` makes it
reachable to devices on your network, so use this only on a trusted network.

## Frontend structure

```text
apps/web/
├── src/
│   ├── app/                  # App component and application entry point
│   ├── assets/               # Images and other static assets
│   ├── components/
│   │   ├── common/           # Shared application dialogs
│   │   └── ui/               # Reusable shadcn/ui primitives
│   ├── features/
│   │   ├── auth/             # Login page and authentication components
│   │   └── todos/            # Todo page, UI, and API hooks
│   ├── helpers/              # API client and cookie helpers
│   ├── interfaces/           # Frontend data interfaces
│   ├── layout/               # Shared and protected layouts
│   ├── reusable/             # Shared constants and image utilities
│   ├── services/             # API service functions
│   ├── stores/               # Zustand state and slices
│   └── styles/               # Global styles
├── .env.example
├── index.html
├── package.json
└── vite.config.ts
```

Run the end-to-end smoke test with `pnpm --filter @todo/web test:e2e`. On a new
machine, install its browser once with
`pnpm --filter @todo/web exec playwright install chromium`.

Run `pnpm --filter @todo/web format` to format the web workspace or
`pnpm --filter @todo/web format:check` to verify formatting. The Husky
pre-commit hook checks formatting, the production build, and Playwright tests.

See the repository [README](../../README.md) for monorepo setup and the
[API README](../api/README.md) for backend structure and endpoint documentation.

Todo API state is managed by TanStack Query hooks in
`src/features/todos/hooks/useTodos.ts`: `useTodos` loads the list,
`useCreateTodo` caches successful creations, `useUpdateTodo` applies
optimistic edits and status changes with rollback on failure, and `useDeleteTodo`
removes todos from the cache after successful deletion. Todo deletion requests
use the reusable confirmation dialog in `src/components/common`. HTTP endpoint
functions remain in `src/services/todo.service.ts`; the page owns modal state
and user-facing mutation feedback.

Each todo card has a white title area and a white body. The title area stays
white when its status changes.
