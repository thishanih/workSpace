# Todo API Contract

This feature consumes existing authenticated endpoints; it does not add or modify backend routes. Requests use the existing web API client, which supplies the configured API base URL and bearer-token handling.

## Status Mapping

| API status    | Board label |
| ------------- | ----------- |
| `pending`     | To Do       |
| `in_progress` | In Progress |
| `completed`   | Completed   |

## List Todos

`GET /api/todos?page={page}&page_size=100&search={search}`

- Authentication: required.
- `page` is 1-based; `page_size` must be between 1 and 100.
- `search` is optional and matches case-insensitive substrings in title and description.
- An empty or whitespace-only `search` value does not filter results.
- The web client requests subsequent pages until the number of loaded items reaches `total`.
- Success response:

```json
{
  "items": [
    {
      "id": "string",
      "creator": {
        "id": "string",
        "name": "string"
      },
      "title": "string",
      "description": "string",
      "status": "pending",
      "created_at": "date-time",
      "updated_at": "date-time"
    }
  ],
  "page": 1,
  "page_size": 100,
  "total": 1
}
```

The example shows the fields used by the board; the API also returns creator
and assignee metadata. The `creator` summary is included on create, list,
get-by-ID, and update responses. Nullable and nested values follow the existing
API definitions. The endpoint returns todos owned by or assigned to the
authenticated user.

## Create Todo

`POST /api/todos`

- Authentication: required.
- Request body:

```json
{
  "title": "string",
  "description": "string"
}
```

- `title` is required and limited to 1–200 characters; `description` is optional and limited to 5,000 characters.
- Omit `status` so the API applies its `pending` default.
- Success: HTTP 201 with a `TodoRead` record.
- Validation failure: HTTP 422. The UI keeps entered values and communicates the failure.

## Update Todo

`PATCH /api/todos/{todo_id}`

- Authentication: required.
- To change status, send:

```json
{
  "status": "in_progress"
}
```

- To edit details, send either or both fields:

```json
{
  "title": "Updated title",
  "description": "Updated description"
}
```

- `title` must be 1–200 characters when provided. `description` may be a string
  of at most 5,000 characters or `null` to clear it. `status` must be one of
  `pending`, `in_progress`, or `completed`.
- At least one of `title`, `description`, or `status` must be provided.
- Success: HTTP 200 with the updated `TodoRead` record.
- Missing or inaccessible todo: HTTP 404. Invalid status or update body: HTTP 422.
- The UI reflects the returned todo on success; on failure it restores the
  previous cached todo and reports the error.

## Delete Todo

`DELETE /api/todos/{todo_id}`

- Authentication: required.
- Success: HTTP 204 with no response body.
- Missing or inaccessible todo: HTTP 404.
- The UI asks for confirmation before sending the request and removes the todo
  from the board only after the API confirms deletion.

## Client Error Handling

Authentication and token-refresh behavior remains the responsibility of the existing shared API client. List failures show a recoverable board error; create and update failures are surfaced without treating an unconfirmed change as saved.
