# Feature Specification: Todo Board

**Feature Branch**: `004-todo-board`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Create a todo board with API-backed listing, adding, and drag-to-update status, based on the provided visual reference."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - View todos by status (Priority: P1)

As a user, I want to see my todos grouped into clear status columns so I can quickly understand what needs doing, what is in progress, and what is complete.

**Why this priority**: Seeing current work is the core value of the board and is independently useful before adding or moving any todos.

**Independent Test**: Load the board with todos in each supported status and verify every todo appears in the matching column with its title and available description.

**Acceptance Scenarios**:

1. **Given** the todo service returns todos in supported statuses, **When** I open the board, **Then** I see each todo in the matching To Do, In Progress, or Completed column.
2. **Given** the todo service returns no todos, **When** I open the board, **Then** I see the three status columns and a clear empty state.
3. **Given** the todo service cannot provide the list, **When** I open the board, **Then** I see an error message and a way to retry, rather than a misleading empty board.
4. **Given** the todo service is still retrieving the list, **When** I open the board, **Then** I see a loading state until the request completes.
5. **Given** the todo service returns a todo with an unsupported status, **When** I open the board, **Then** the todo is not silently hidden and I am told that its status cannot be displayed.

---

### User Story 2 - Add a todo (Priority: P1)

As a user, I want to add a todo from the board so I can capture work without leaving the list.

**Why this priority**: Creating todos is an explicitly requested core action and makes the board useful for new work.

**Independent Test**: Submit a todo with a title and optional description, then verify that it appears in To Do after the service confirms creation.

**Acceptance Scenarios**:

1. **Given** the board is available, **When** I submit a todo with a title and optional description, **Then** the new todo is created and appears in To Do.
2. **Given** the title is blank, **When** I submit the form, **Then** the todo is not submitted and I am told that a title is required.
3. **Given** the service rejects creation, **When** I submit a todo, **Then** I see an error and the form retains my entered information.

---

### User Story 3 - Move a todo between statuses (Priority: P1)

As a user, I want to drag a todo card to another status column so I can update its progress directly from the board.

**Why this priority**: Moving cards is an explicit part of the requested board interaction and keeps the displayed work organized as progress changes.

**Independent Test**: Move a todo between two status columns and verify its status is saved and remains correct after reloading the board.

**Acceptance Scenarios**:

1. **Given** a todo is in one status column, **When** I move its card to another column, **Then** its status is updated and the card appears in the destination column.
2. **Given** the status update is rejected, **When** I move a card, **Then** it returns to its original column and I see an error message.
3. **Given** I cannot use a drag gesture, **When** I choose a status through an accessible alternative, **Then** the same status update is performed.

---

### User Story 4 - Edit a todo (Priority: P1)

As a user, I want to edit a todo's title and description so I can keep its details accurate.

**Why this priority**: Todo details can change after creation, so editing is required to maintain useful board content.

**Independent Test**: Edit a todo's title and description, then verify the board reflects the saved values after the service confirms the update.

**Acceptance Scenarios**:

1. **Given** a todo is on the board, **When** I edit its title or description, **Then** the updated values appear after the service confirms the change.
2. **Given** I clear the description, **When** I save the edit, **Then** the service receives an explicit cleared description and the card no longer shows one.
3. **Given** the service rejects an edit, **When** I save changes, **Then** the saved todo remains unchanged, the form retains my edits, and I see an error.

---

### User Story 5 - Delete a todo (Priority: P1)

As a user, I want to delete a todo after confirming so I can remove work that is no longer needed.

**Why this priority**: Users need a safe way to remove obsolete work without accidental deletion.

**Independent Test**: Cancel a deletion and verify the todo remains; confirm another deletion and verify it disappears only after the service confirms success.

**Acceptance Scenarios**:

1. **Given** a todo is on the board, **When** I choose Delete, **Then** I see a confirmation dialog naming the todo.
2. **Given** the confirmation dialog is open, **When** I cancel, **Then** the dialog closes and the todo remains.
3. **Given** I confirm deletion, **When** the service confirms success, **Then** the todo is removed from the board.
4. **Given** the service rejects deletion, **When** I confirm deletion, **Then** the todo remains and I see an error in the confirmation dialog.

---

### User Story 6 - Add a title accent to todo cards (Priority: P2)

As a user, I want todo cards to have a soft title accent and a white body so the board feels organized and remains easy to read.

**Why this priority**: A consistent title accent improves card hierarchy without changing todo content or workflow.

**Independent Test**: Load todos in the status columns and verify each title area has a solid color, each card body is white, and the title color remains unchanged when a todo moves.

**Acceptance Scenarios**:

1. **Given** a todo is displayed in a status column, **When** I view its card, **Then** its title area has a solid color and the rest of the card stays white.
2. **Given** a todo moves between status columns, **When** its card is rendered in the destination, **Then** its title area keeps the same color.
3. **Given** the todo list is empty, **When** I view the board, **Then** no todo cards or title areas are shown.

## Edge Cases

- The service returns an empty list; all three columns remain visible with an empty state.
- The list request fails; the board distinguishes the failure from an empty list and allows retry.
- The create request fails; entered values remain available for correction or retry, and no unsaved card is presented as saved.
- The status update fails; the card returns to its last confirmed column and the failure is communicated.
- The service returns a todo with a status the board does not recognize; the todo is not silently discarded and the user is informed that the board could not display it correctly.
- The user submits the add form repeatedly while a create request is pending; only one todo is created for that submission.
- An edit request fails; unsaved values remain available in the form while the saved todo is restored.
- A delete request fails; the todo remains on the board and the confirmation dialog explains the failure.
- A delete request is pending; the confirmation dialog cannot be dismissed or submitted again.
- A todo has a long title or description; its card background does not obscure the text.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The board MUST retrieve todos from the existing todo service and group them into To Do, In Progress, and Completed columns according to their statuses.
- **FR-002**: Each todo card MUST show its title and show its description when one is available.
- **FR-003**: The board MUST provide a clear loading state, an empty state, and a recoverable error state for loading todos.
- **FR-004**: Users MUST be able to create a todo from the board with a required title and an optional description.
- **FR-005**: The board MUST show a newly created todo in To Do only after the service confirms creation.
- **FR-006**: Users MUST be able to change a todo's status by moving its card to another status column.
- **FR-007**: Users MUST have an accessible alternative to dragging a card to choose its status.
- **FR-008**: The board MUST save status changes through the existing todo service and reflect the confirmed status.
- **FR-009**: If a create or status update fails, the board MUST communicate the failure and preserve a safe retry path without representing the change as saved.
- **FR-010**: The board MUST not silently omit todos whose statuses it cannot display.
- **FR-011**: Users MUST be able to edit a todo's title and description through the existing todo service.
- **FR-012**: The board MUST treat an empty edited description as an explicit request to clear it.
- **FR-013**: If an edit fails, the board MUST restore the last saved todo, preserve the form's edits, and communicate the failure.
- **FR-014**: Users MUST confirm before the board sends a todo deletion request, using the shared confirmation dialog.
- **FR-015**: The board MUST remove a todo only after the service confirms deletion; on failure it MUST retain the todo and report the error.
- **FR-016**: A pending deletion MUST prevent duplicate confirmation and prevent the dialog from being dismissed.
- **FR-017**: Each todo card's title area and remaining card background MUST be solid white.
- **FR-018**: The title background color for a todo MUST remain the same when its status changes.
- **FR-019**: Todo card text MUST remain legible against the title background color.

### Key Entities

- **Todo**: A unit of work with a title, an optional description, and a status. Its saved values come from the todo service.
- **Todo status**: The progress category used to place a todo in the To Do, In Progress, or Completed column.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In all acceptance tests, every todo returned with a supported status appears exactly once in its matching column.
- **SC-002**: A user can create a todo with a title and optional description in under one minute, and it appears in the board after successful confirmation.
- **SC-003**: In all acceptance tests, successful status changes remain reflected after the board is reloaded.
- **SC-004**: In all tested create and status-update failures, the board clearly communicates the failure and does not display the change as saved.
- **SC-005**: A user can move a todo to another status using either a drag gesture or an accessible alternative.
- **SC-006**: In all tested edit failures, the saved todo remains unchanged and the user's unsaved form values remain available.
- **SC-007**: A todo is removed from the board only after a successful deletion response; canceled and failed deletions preserve it.
- **SC-008**: Every todo card displays a solid-colored title area, a white body, and the same title color after a status change.

## Assumptions

- The existing todo service supports listing, creating, editing, status updates, and deletion of todos.
- The service is the source of truth; a new todo starts in To Do, and the board only treats a change as saved after service confirmation.
- The supported statuses map to To Do, In Progress, and Completed.
- The provided image is a visual reference for a status-column board. Filtering, sorting, and other board views are out of scope.
- The board follows the existing application's established interface conventions.
