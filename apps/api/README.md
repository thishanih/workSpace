# Todo API

The backend is a FastAPI service backed by MongoDB. The application is created
in `app/main.py`; routers are collected in `app/routers/api.py` and mounted
under `/api`.

## Backend structure

```text
apps/api/
├── app/
│   ├── core/                 # Configuration, database, security, exceptions
│   ├── dependencies/         # Authentication, authorization, database access
│   ├── middleware/           # Authentication, error handling, rate limiting
│   ├── modules/
│   │   ├── activities/       # Activity history endpoints and logic
│   │   ├── auth/             # Registration, login, token refresh
│   │   ├── comments/         # Todo comment endpoints and logic
│   │   ├── health/           # Health check
│   │   ├── todos/            # Todo endpoints and logic
│   │   └── users/            # Current-user profile endpoints
│   ├── routers/api.py        # Combines module routers
│   ├── utils/                # IDs, pagination, responses, validation
│   └── main.py               # FastAPI app and middleware setup
├── tests/integration/        # API integration tests
├── .env.example              # Local configuration template
├── Dockerfile
├── pyproject.toml             # Ruff configuration
├── requirements.txt
└── requirements-dev.txt
```

## API endpoints

All paths below are prefixed with `/api`. Except for the health check,
registration, login, and logout, endpoints require
`Authorization: Bearer <access_token>`. Logout uses the current refresh token
in its request body.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `POST` | `/auth/register` | Register and receive access and refresh tokens |
| `POST` | `/auth/login` | Sign in and receive access and refresh tokens |
| `POST` | `/auth/refresh` | Rotate a refresh token |
| `POST` | `/auth/logout` | Revoke the supplied refresh token |
| `GET` | `/users/me` | Read the current user's profile |
| `PATCH` | `/users/me` | Update the current user's name |
| `GET` | `/todos` | List accessible todos |
| `POST` | `/todos` | Create a todo; admins may optionally provide `assignee_ids` |
| `GET` | `/todos/{todo_id}` | Read a todo |
| `PATCH` | `/todos/{todo_id}` | Update a todo |
| `PUT` | `/todos/{todo_id}/assignee` | Assign a todo (admins only) |
| `DELETE` | `/todos/{todo_id}` | Delete a todo and its comments |
| `GET` | `/todos/{todo_id}/comments` | List comments |
| `POST` | `/todos/{todo_id}/comments` | Add a comment |
| `PATCH` | `/todos/{todo_id}/comments/{comment_id}` | Update a comment |
| `DELETE` | `/todos/{todo_id}/comments/{comment_id}` | Delete a comment |
| `GET` | `/activities` | List the current user's activity history |
| `GET` | `/activities/{activity_id}` | Read an activity |

Todo, comment, and activity list endpoints accept `page` and `page_size`
parameters. The todo list also accepts an optional `search` parameter that
matches case-insensitive substrings in titles and descriptions. The activity
list accepts `todo_id`. Todo responses include a nested `creator` object with
the creator's ID and name. See the root
[README](../../README.md#api-endpoints) for endpoint permissions, response
details, validation behavior, and local setup.

## Run and test

From the repository root, follow the [local setup instructions](../../README.md#run-locally).
Start the API from this directory with:

```bash
uvicorn app.main:app --reload
```

Interactive API documentation is available at `http://127.0.0.1:8000/docs`.
Run the API integration tests from this directory with:

```bash
python -m pytest
```
