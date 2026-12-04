# Data Model: Todo Board

## Todo

Represents a persisted unit of work returned by the existing todo API.

| Field | Type | Constraints and use |
|---|---|---|
| `id` | string | API identifier; used to target updates |
| `title` | string | Required; 1–200 characters |
| `description` | string, optional | Optional; maximum 5,000 characters |
| `status` | `pending \| in_progress \| completed` | Required API status |
| `created_at` | date-time string | Returned by the API |
| `updated_at` | date-time string | Returned by the API |

The API also returns `assignee_id` and `assignee` metadata, which the board does not need to render. Pagination metadata is returned separately from each todo. Additional response fields may be ignored by the board unless a later requirement needs them.

## Board Status

The board presents the API enum using these labels:

| API value | Board column |
|---|---|
| `pending` | To Do |
| `in_progress` | In Progress |
| `completed` | Completed |

Any transition between these supported statuses is submitted as a status update. The API remains authoritative; after a failed update the card returns to its last confirmed status.

## Create Todo Input

| Field | Type | Validation |
|---|---|---|
| `title` | string | Required; 1–200 characters; blank-only input is rejected |
| `description` | string, optional | Maximum 5,000 characters |

The web client omits status on creation so the API applies its default `pending` status. The API response becomes the displayed record after successful creation.

## Board View State

The board has mutually exclusive load states: loading, loaded with zero or more todos, and load error with retry available. Create and status-update requests have pending and failed states in addition to their confirmed data. Failed mutations must not be presented as saved; status-update failure restores the last confirmed status, and create failure leaves the user's form values available.

## Relationships

- The API's list operation returns todos owned by or assigned to the authenticated user.
- A board contains many todos; each todo appears in the column corresponding to its status.
- A todo has one status at a time.
