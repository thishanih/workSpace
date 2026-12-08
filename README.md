# Todo Monorepo

This repository contains a FastAPI/MongoDB API and a React web application in
separate workspaces. Shared tooling and container orchestration live at the
repository root. See the [API README](apps/api/README.md) and
[web README](apps/web/README.md) for application-specific structure and details.

## Project structure

```text
todo-api/
├── apps/
│   ├── api/
│   │   ├── app/
│   │   ├── tests/
│   │   ├── .env.example
│   │   ├── Dockerfile
│   │   ├── requirements.txt
│   │   ├── requirements-dev.txt
│   │   ├── pyproject.toml
│   │   └── README.md
│   └── web/
│       ├── src/
│       ├── e2e/
│       ├── .env.example
│       ├── package.json
│       ├── vite.config.ts
│       └── README.md
├── packages/
│   ├── eslint-config/
│   ├── shared-types/
│   └── typescript-config/
├── .github/workflows/ci.yml
├── .pre-commit-config.yaml      # Central hook; API and web checks are separate
├── docker-compose.yml
├── README.md
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

## Run locally

Create and activate a virtual environment, then install the API development
dependencies:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r apps/api/requirements-dev.txt
```

Configure the API and web environments separately. The API reads
`apps/api/.env`; the Vite web app reads `apps/web/.env.local`.
By default, the API allows the local frontend origin
`http://127.0.0.1:5173`. Set `CORS_ORIGINS` to a JSON array of trusted origins
when deploying the frontend elsewhere.

```bash
test -e apps/api/.env || cp apps/api/.env.example apps/api/.env
test -e apps/web/.env.local || cp apps/web/.env.example apps/web/.env.local
```

These commands preserve existing local values and create the files only when
they do not already exist.

Set `JWT_SECRET_KEY` in `apps/api/.env` to a private random value with at least
32 characters. Keep real secrets in ignored local env files and never commit
them. The API's Python environment is managed independently from the web
workspace.

```bash
cd apps/api
uvicorn app.main:app --reload
```

The health endpoint is available at `http://127.0.0.1:8000/api/health`. Interactive
API docs are available at `http://127.0.0.1:8000/docs`.

The web project and pnpm workspace manifests are structure/configuration only;
JavaScript dependencies have not been installed. After explicitly setting up
pnpm dependencies, start the web app with `pnpm --filter @todo/web dev`.

## Docker Compose

After creating `apps/api/.env` from the example, start MongoDB, the API, and
the React web app with:

```bash
docker compose up --build
```

The web app is available at `http://127.0.0.1:5173`, the API at
`http://127.0.0.1:8000`, and MongoDB data is stored in the named `mongo_data`
volume. Stop the services with `docker compose down`.

## API endpoints

All endpoints are under `/api`. Except for health, public registration, login,
refresh, and logout, requests require `Authorization: Bearer <access_token>`.
Refresh and logout use the current refresh token in their request bodies.

Public registration requires a `workspace_name` and creates a workspace with
the registering user as its owner. Users belong to exactly one workspace;
workspace data and assignments are isolated by workspace. See the
[API migration instructions](apps/api/README.md#migrating-existing-data) before
deploying this version against existing data.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `POST` | `/auth/register` | Register and receive access and refresh tokens |
| `POST` | `/auth/register/member` | Create a user or admin in the caller's workspace (owner/admin) |
| `POST` | `/auth/login` | Sign in and receive access and refresh tokens |
| `POST` | `/auth/refresh` | Rotate a refresh token and receive a new token pair |
| `POST` | `/auth/logout` | Revoke the supplied refresh token and sign out this session |
| `GET` | `/workspaces/me` | Read the current workspace (owner/admin) |
| `PATCH` | `/workspaces/me` | Rename the current workspace (owner/admin) |
| `POST` | `/workspaces/me/deactivate` | Deactivate the current workspace (owner) |
| `POST` | `/workspaces/me/reactivate` | Reactivate the current workspace (owner) |
| `DELETE` | `/workspaces/me` | Soft-delete the current workspace (owner) |
| `GET` | `/users/me` | Read the current user profile |
| `PATCH` | `/users/me` | Update the current user's name |
| `GET` | `/todos` | List the current user's todos |
| `POST` | `/todos` | Create a todo |
| `GET` | `/todos/{todo_id}` | Read a todo |
| `PATCH` | `/todos/{todo_id}` | Update a todo (todo creator or workspace owner/admin) |
| `PUT` | `/todos/{todo_id}/assignee` | Assign a todo within the workspace |
| `DELETE` | `/todos/{todo_id}` | Delete a todo and its comments |
| `GET` | `/todos/{todo_id}/comments` | List comments |
| `POST` | `/todos/{todo_id}/comments` | Add a comment |
| `PATCH` | `/todos/{todo_id}/comments/{comment_id}` | Update a comment |
| `DELETE` | `/todos/{todo_id}/comments/{comment_id}` | Delete a comment |
| `GET` | `/activities` | List the current user's activity history |
| `GET` | `/activities/{activity_id}` | Read an activity |

Todo status values are `pending`, `in_progress`, and `completed`. List endpoints
accept `page` and `page_size` query parameters. `GET /todos` also accepts an
optional `search` parameter, matching text as a case-insensitive substring of
todo titles and descriptions. Users can list and read todos they own or that
are assigned to them. Only a todo's creator can delete it; its creator and the
workspace owner or admins can update it. Owner/admin members can create users
or admins through `/auth/register/member`; the request accepts `email`, `name`,
`password`, and `role` (`user` or `admin`). The caller's workspace is assigned
automatically. Email addresses remain globally unique.

Deactivated workspaces block normal API access and member login. An owner can
still log in or refresh a token to call the reactivation endpoint. Soft-deleted
workspaces cannot be reactivated through the API.

List access remains scoped to owned and assigned todos. The built-in rate
limiter is process-local; use a shared rate-limiting store if deploying
multiple workers.

Todo responses include a nested `creator` summary with the creator's `id` and
`name`, plus an `assignees` array of `{id, name}` summaries.
The `POST /todos` body may include `assignee_ids`; an empty or omitted list
creates an unassigned todo. Any authenticated user can assign todos within
their workspace. The assignment endpoint accepts
`{"assignee_ids": ["<user-id>", "<another-user-id>"]}`. Every assignee can list
and read the todo. All assignee IDs must identify users in the same workspace; invalid
identifiers and missing users or todos return 404.

### Request validation errors

Invalid request bodies and query parameters return HTTP 422 with a JSON `detail`
array. Each issue contains `loc` (the input location), `msg` (a concise reason),
and `type` (the validation category). The response does not echo submitted
values, request bodies, or internal diagnostics. Authentication failures remain
401, and malformed or missing resource identifiers remain 404.

Import `postman/todo-api.postman_collection.json` into Postman to try the
endpoints. Run **Auth → Register** first; it saves the access and refresh
tokens. The access token is used by protected requests. When it expires, send
the current refresh token to `/auth/refresh`; each successful refresh rotates
the refresh token, so clients must replace both saved tokens with the response.
Refresh tokens expire after seven days by default (`REFRESH_TOKEN_EXPIRE_DAYS`)
and can only be used once. To sign out, send the current refresh token to
`/auth/logout`; repeated logout requests are safe. The client clears both local
tokens, while an already-issued access token remains valid until it expires.

## Connect the Postman MCP server in VS Code

The workspace includes `.vscode/mcp.json` configured for Postman's full US
remote MCP endpoint (`https://mcp.postman.com/mcp`). In VS Code, start the
`postman` MCP server from the MCP servers view and complete the OAuth sign-in
prompt. To make this API's requests available to the MCP server, import
`postman/todo-api.postman_collection.json` into a Postman workspace first. Set
the collection's `baseUrl` variable to `http://127.0.0.1:8000`.

The configured Postman workspace has a `Fast API` collection with requests and
saved success-response examples for all 18 API endpoints above. The local
collection export is `postman/todo-api.postman_collection.json`. Token values
in saved auth responses are placeholders, not valid credentials. Ask Copilot
to inspect the `Fast API` collection with prompts such as:

```text
Using the Postman MCP server, list every request in the Fast API collection,
grouped by folder, with its HTTP method and URL.
```

```text
Using the Postman MCP server, show the request details and example body for
each request in Auth, Users, Todos, Comments, and Activities in the Fast API
collection. Include the Health Check request too.
```

The collection includes requests for `GET /api/health`; register, login, and
refresh under `/api/auth`; profile read and update under `/api/users/me`; list,
create, read, update, assign, and delete under `/api/todos`; list, create,
update, and delete under `/api/todos/{todo_id}/comments`; and list and read
under `/api/activities`. Run the requests from Postman after reviewing them.
Register or log in first to populate the saved tokens, and create a todo before
trying requests that use `todoId`.

## Spec-driven development

This project includes GitHub Spec Kit skills for Copilot. Open the project in
VS Code, start a new Copilot chat, and run these commands **in the chat**, one
at a time:

1. `/speckit-constitution` — establish the project's principles.
2. `/speckit-specify <feature description>` — create a feature spec.
3. `/speckit-plan` — create an implementation plan.
4. `/speckit-tasks` — break the plan into tasks.
5. `/speckit-implement` — implement the tasks.
6. `/speckit-converge` — check for remaining work.

If the skills do not appear, reload VS Code and start a new chat. See the
[Spec Kit quickstart](https://github.github.io/spec-kit/quickstart.html) for
optional clarification and review steps.

For new or changed API endpoints, update
[`postman/todo-api.postman_collection.json`](postman/todo-api.postman_collection.json)
and verify the request against the implemented endpoint before marking the
feature complete. Use the existing Postman MCP server when needed and
available; it is not required to update the repository collection.

Alternatively, write specs manually. For new features and behavior changes,
agree on a spec before changing application code. Keep each feature's artifacts
together in
`specs/<feature-name>/`:

1. Copy [`specs/template.md`](specs/template.md) to
   `specs/<feature-name>/spec.md`.
2. Describe the user problem, desired behavior, and observable acceptance
   criteria. For API changes, include routes, request/response shapes,
   authentication and authorization, validation and error behavior, and any
   persistence or compatibility implications.
3. Break the accepted criteria into small, verifiable tasks in the spec.
   Identify the tests and documentation needed to prove each criterion.
4. Implement only after the spec is clear. Update task checkboxes as work
   progresses, and adjust the spec when implementation reveals a necessary
   change.
5. Before considering the feature done, run the relevant checks from
   [Run integration tests](#run-integration-tests) and
   [Checks before committing](#checks-before-committing), then verify every
   acceptance criterion.

Keep specs focused on behavior rather than prescribing unnecessary
implementation details. Record unresolved product decisions as open questions
instead of silently choosing a behavior.

## Run API integration tests

Integration tests use a fresh in-memory MongoDB mock per test and do not use
ordinary database data. Install the API development dependencies first. Run the
endpoint suite twice to verify it is repeatable:

```bash
cd apps/api
python -m pytest tests/integration
python -m pytest tests/integration
```

Run the complete test suite with:

```bash
cd apps/api
python -m pytest
```

The mock-based suite verifies application endpoint behavior and isolation; it
does not verify real MongoDB TTL timing, database concurrency, or performance.
See the
[endpoint coverage matrix](specs/001-api-endpoint-tests/contracts/endpoint-coverage.md)
for the scenarios mapped to each route.

## Checks before committing

Install the Git hook from the repository root after installing the API
development dependencies:

```bash
python -m pip install -r apps/api/requirements-dev.txt
python -m pre_commit install
```

The root pre-commit configuration separates API checks (Ruff format, Ruff lint,
and pytest) from the dependency-free web structure check. Keep the root virtual
environment activated when committing. To run all checks manually:

```bash
python -m pre_commit run --all-files
```
