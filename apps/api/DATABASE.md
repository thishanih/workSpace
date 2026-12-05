# Database Structure

The API stores data in MongoDB using BSON documents. The default database name
is `todo_api`; `MONGO_URI` and `MONGO_DATABASE` can override the connection
settings. MongoDB creates an `_id` index for every collection. The application
initializes the additional indexes listed below when it first accesses the
database.

## Collections

### `workspaces`

| Field | BSON type | Description |
| --- | --- | --- |
| `_id` | ObjectId | Workspace identifier |
| `name` | string | Workspace name |
| `status` | string | `active`, `deactivated`, or `deleted` |
| `created_at` | date | Creation time in UTC |
| `updated_at` | date | Last update time in UTC |

Public registration creates an `active` workspace and makes the registering
user its `owner`. An owner or admin can add `user` or `admin` members to that
workspace. Owners control workspace status: `deactivated` blocks normal access
until an owner reactivates it, and `deleted` is a soft-delete that cannot be
reversed through the API.

### `users`

| Field | BSON type | Description |
| --- | --- | --- |
| `_id` | ObjectId | User identifier |
| `email` | string | Normalized, lowercase email; unique |
| `name` | string | User's display name |
| `workspace_id` | string | ID of the user's single workspace |
| `role` | string | `owner`, `admin`, or `user`; public registration creates an owner |
| `password_hash` | string | Hashed password; never returned by the user API |
| `created_at` | date | Creation time in UTC |
| `updated_at` | date | Last profile update time in UTC |

### `todos`

| Field | BSON type | Description |
| --- | --- | --- |
| `_id` | ObjectId | Todo identifier |
| `workspace_id` | string | ID of the workspace containing the todo |
| `owner_id` | string | ID of the user who owns/created the todo |
| `title` | string | Required title, maximum 200 characters |
| `description` | string or null | Optional description, maximum 5,000 characters |
| `status` | string | `pending`, `in_progress`, or `completed`; defaults to `pending` |
| `assignee_ids` | array of strings | User IDs assigned to the todo; defaults to an empty array |
| `created_at` | date | Creation time in UTC |
| `updated_at` | date | Last todo update time in UTC |

Older todo documents may contain the singular `assignee_id` field. The API
still recognizes it when checking access and constructing responses; new writes
use `assignee_ids`.

The API derives `creator` and `assignees` in todo responses by looking up user
documents. These are response fields, not stored fields.

### `comments`

| Field | BSON type | Description |
| --- | --- | --- |
| `_id` | ObjectId | Comment identifier |
| `workspace_id` | string | ID of the workspace containing the comment |
| `todo_id` | string | ID of the related todo |
| `owner_id` | string | ID of the todo owner |
| `author_id` | string | ID of the comment author |
| `body` | string | Comment text, maximum 2,000 characters |
| `created_at` | date | Creation time in UTC |
| `updated_at` | date | Last comment update time in UTC |

### `activities`

| Field | BSON type | Description |
| --- | --- | --- |
| `_id` | ObjectId | Activity identifier |
| `workspace_id` | string | ID of the workspace containing the activity |
| `owner_id` | string | ID of the user whose activity history contains the entry |
| `actor_id` | string | ID of the user who performed the action |
| `todo_id` | string | Related todo ID |
| `action` | string | Action, such as `created`, `updated`, `assigned`, or `deleted` |
| `entity_type` | string | Related entity type, currently `todo` or `comment` |
| `entity_id` | string | ID of the affected entity |
| `summary` | string | Human-readable activity description |
| `created_at` | date | Activity time in UTC |

### `refresh_tokens`

| Field | BSON type | Description |
| --- | --- | --- |
| `_id` | string | JWT `jti` value; identifies the refresh token |
| `workspace_id` | string | ID of the token's workspace |
| `user_id` | string | ID of the token's user |
| `expires_at` | date | Expiration time in UTC |

Refresh tokens are single-use: refreshing deletes the consumed token record and
stores a new one. MongoDB's TTL index removes expired records asynchronously;
the API also checks the expiration time when consuming a token.

### `schema_migrations`

| Field | BSON type | Description |
| --- | --- | --- |
| `_id` | string | Migration identifier (`legacy-workspace-v1`) |
| `workspace_id` | string | ID of the shared legacy workspace |
| `owner_id` | string | ID of the selected workspace owner |
| `completed_at` | date | Completion time in UTC; absent while migration is incomplete |

The marker allows the legacy workspace migration to resume after interruption
with the same owner. See the [migration instructions](README.md#migrating-existing-data).

## Indexes

| Collection | Index | Options / purpose |
| --- | --- | --- |
| `users` | `email` | Unique |
| `users` | `workspace_id` | Workspace membership |
| `refresh_tokens` | `expires_at` | TTL index (`expireAfterSeconds: 0`) |
| `todos` | `(workspace_id, owner_id, created_at DESC)` | Owner todo listings |
| `comments` | `(workspace_id, todo_id, created_at DESC)` | Todo comment listings |
| `activities` | `(workspace_id, owner_id, created_at DESC)` | Owner activity listings |

Existing deployments may also retain indexes from earlier versions; the
application creates the indexes above but does not remove older indexes.

## Relationships and behavior

```mermaid
erDiagram
    WORKSPACES ||--o{ USERS : contains
    WORKSPACES ||--o{ TODOS : contains
    WORKSPACES ||--o{ COMMENTS : contains
    WORKSPACES ||--o{ ACTIVITIES : contains
    WORKSPACES ||--o{ REFRESH_TOKENS : contains
    USERS ||--o{ TODOS : owns
    USERS }o--o{ TODOS : assigned_to
    TODOS ||--o{ COMMENTS : has
    USERS ||--o{ COMMENTS : authors
    USERS ||--o{ ACTIVITIES : owns
    USERS ||--o{ ACTIVITIES : acts
    TODOS ||--o{ ACTIVITIES : relates_to
    USERS ||--o{ REFRESH_TOKENS : has
```

The IDs linking collections are stored as strings in document fields; MongoDB
does not enforce foreign keys. Deleting a todo also deletes its comments and
records a deletion activity. Activity documents are retained independently.

## Implementation references

- [Database connection and indexes](app/core/database.py)
- [Database settings](app/core/config.py)
- [User and authentication persistence](app/modules/auth/service.py)
- [Workspace persistence and lifecycle](app/modules/workspaces/service.py)
- [Todo persistence](app/modules/todos/service.py)
- [Comment persistence](app/modules/comments/service.py)
- [Activity persistence](app/modules/activities/service.py)
