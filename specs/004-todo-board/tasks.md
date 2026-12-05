# Tasks: Todo Board

**Input**: Design documents from `specs/004-todo-board/`

**Prerequisites**: plan.md, spec.md; research.md, data-model.md, contracts/, and quickstart.md

**Tests**: No separate automated-test authoring tasks are included because the feature specification does not explicitly request them. Run the existing validation commands in the final phase.

**Organization**: Tasks are grouped by user story after shared setup and foundational API integration.

## Phase 1: Setup

**Purpose**: Establish the shared todo contract types used by the board and API service.

- [x] T001 Define API-aligned todo, status, list-response, create-input, and update-input types in `apps/web/src/interfaces/todo.ts`; use [data-model.md](data-model.md) as the canonical definition for `Todo.id`, `Todo.title`, `Todo.description`, `Todo.status`, `Todo.created_at`, `Todo.updated_at`, `Create Todo Input.title`, and `Create Todo Input.description`.

## Phase 2: Foundational

**Purpose**: Implement the shared API integration required by all user stories.

- [x] T002 Implement authenticated list, create, and status-update functions in `apps/web/src/services/todo.service.ts` using the existing API client and [contracts/todo-api.md](contracts/todo-api.md); fetch every list page using the API's supported pagination and use the existing POST and PATCH routes.

**Checkpoint**: Shared todo types and API operations are available before board stories begin.

## Phase 3: User Story 1 - View todos by status (Priority: P1)

**Goal**: Show todos from the service in To Do, In Progress, and Completed columns, with distinct loading, empty, and recoverable error states.

**Independent Test**: Load todos in all supported statuses and verify each appears once in its matching column with its title and available description. Also verify the empty, loading, list-error/retry, and unsupported-status states.

- [x] T003 [P] [US1] Create the todo card presentation for title and optional description in `apps/web/src/features/todos/components/TodoCard.tsx`.
- [x] T004 [P] [US1] Create a status column that displays its heading, empty state, and todo cards in `apps/web/src/features/todos/components/TodoColumn.tsx`.
- [x] T005 [US1] Compose the three status columns and explicitly surface todos with unsupported statuses in `apps/web/src/features/todos/components/TodoBoard.tsx`.
- [x] T006 [US1] Replace local-only todo loading in `apps/web/src/features/todos/TodoPage.tsx` with the query-backed full list and loading, empty, error, and retry states; render the board from T005.

**Checkpoint**: The board lists API todos correctly and handles loading, empty, failed, and unsupported-status responses.

## Phase 4: User Story 2 - Add a todo (Priority: P1)

**Goal**: Allow users to create a todo from the board and show it only after the API confirms creation.

**Independent Test**: Submit a valid title with an optional description and verify the returned todo appears in To Do. Verify blank titles are rejected, repeated submission is prevented while pending, and failures preserve entered values.

- [x] T007 [P] [US2] Create the add-todo form in `apps/web/src/features/todos/components/AddTodoForm.tsx`; apply the canonical rules in [data-model.md](data-model.md) for `Create Todo Input.title` and `Create Todo Input.description`.
- [x] T008 [US2] Wire the form to the create function in `apps/web/src/features/todos/TodoPage.tsx`; disable duplicate submission while pending, add the returned todo to the board only on success, and preserve form values with a visible error on failure.

**Checkpoint**: A user can add a todo from the board without presenting an unconfirmed creation as saved.

## Phase 5: User Story 3 - Move a todo between statuses (Priority: P1)

**Goal**: Let users move todo cards between status columns and persist the selected status.

**Independent Test**: Move a card to another column and verify the confirmed status remains after reload. Verify a failed update restores the previous status and that status can also be chosen without dragging.

- [x] T009 [P] [US3] Add card drag-and-drop and an accessible status-selection action in `apps/web/src/features/todos/components/TodoCard.tsx`, `apps/web/src/features/todos/components/TodoColumn.tsx`, and `apps/web/src/features/todos/components/TodoBoard.tsx`; report the requested destination status through a callback.
- [x] T010 [US3] Connect status changes to the PATCH function in `apps/web/src/features/todos/TodoPage.tsx`; reflect the confirmed response and restore the last confirmed status with an error message if the update fails.

**Checkpoint**: Dragging and the accessible alternative both persist status changes and recover correctly from failures.

## Phase 6: User Story 4 - Edit a todo (Priority: P1)

**Goal**: Allow users to edit todo titles and descriptions and show changes only after the API confirms them.

**Independent Test**: Save an edit and verify updated values; simulate an API failure and verify the original todo remains while the form retains the entered values.

- [x] T011 [US4] Generalize the update input, API service, and query mutation for title, description, and status; integrate edit mode in the reusable todo form and page in `apps/web/src/interfaces/todo.ts`, `apps/web/src/services/todo.service.ts`, `apps/web/src/features/todos/hooks/useTodos.ts`, `apps/web/src/features/todos/components/TodoFormDialog.tsx`, and `apps/web/src/features/todos/TodoPage.tsx`, using `data-model.md` as canonical for `Todo.title` and `Todo.description`.
- [x] T012 [US4] Extend `apps/web/e2e/todo.spec.ts` to verify editing, clearing descriptions, and preserving saved values and form input when an update fails.

**Checkpoint**: Todo edits use the API, clear descriptions explicitly, and recover from failures.

## Phase 7: User Story 5 - Delete a todo (Priority: P1)

**Goal**: Provide a reusable confirmation dialog and remove todos only after the API confirms deletion.

**Independent Test**: Cancel and confirm deletions; verify cancellation and API failure retain the todo, while successful deletion removes it.

- [x] T013 [US5] Add the shared confirmation dialog in `apps/web/src/components/common/ConfirmationDialog.tsx`; implement the delete API service and query mutation, then wire the confirmation flow and error state in `apps/web/src/services/todo.service.ts`, `apps/web/src/features/todos/hooks/useTodos.ts`, `apps/web/src/features/todos/components/TodoCard.tsx`, `apps/web/src/features/todos/components/TodoBoard.tsx`, `apps/web/src/features/todos/components/TodoColumn.tsx`, and `apps/web/src/features/todos/TodoPage.tsx`, using `data-model.md` as canonical for `Todo.id`.
- [x] T014 [US5] Extend `apps/web/e2e/todo.spec.ts` to verify delete cancellation, confirmed API deletion, and failure recovery.

**Checkpoint**: The shared confirmation dialog protects deletions, and errors leave todos recoverable.

## Phase 8: User Story 6 - Use a white title area on todo cards (Priority: P2)

**Goal**: Keep todo card title areas and card bodies white.

**Independent Test**: Load todos and verify their title areas and card bodies are white, and the title background stays white after a status change.

- [x] T015 [US6] Keep the title area and card body white in `apps/web/src/features/todos/components/TodoCard.tsx`.
- [x] T016 [US6] Extend `apps/web/e2e/todo.spec.ts` to verify the title color stays the same after a status move and reload.

**Checkpoint**: Todo cards have white title areas and bodies, consistently across status changes.

## Final Phase: Polish & Validation

**Purpose**: Validate the complete feature against its documented workflow and existing project checks.

- [x] T017 Update `apps/web/README.md`, `specs/004-todo-board/spec.md`, and `specs/004-todo-board/quickstart.md` for todo card backgrounds, then run the documented validations.

## Dependencies & Execution Order

### Task Dependencies

- **T001**: No prerequisites.
- **T002**: Depends on T001.
- **T003 and T004**: Depend on T001 and can run in parallel.
- **T005**: Depends on T003 and T004.
- **T006**: Depends on T002 and T005.
- **T007**: Depends on T001 and the board route from T006.
- **T008**: Depends on T007 and T006.
- **T009**: Depends on T003 and T004; can run in parallel with T007 after User Story 1.
- **T010**: Depends on T008 and T009 because both story integrations update `TodoPage.tsx`.
- **T011 and T013**: Depend on User Stories 1–3 because they extend the existing board, todo form, and update integration.
- **T012**: Depends on T011.
- **T014**: Depends on T013.
- **T015**: Depends on T002 and T006.
- **T016**: Depends on T015.
- **T017**: Depends on all desired stories being complete.

### User Story Dependencies

- **User Story 1 (P1)**: Starts after the shared API types and service are ready; no dependency on another story.
- **User Story 2 (P1)**: Depends on User Story 1's board route so the add action is available from the board.
- **User Story 3 (P1)**: Depends on User Story 1's cards and columns. Its UI work can proceed alongside the User Story 2 form; page-level mutation wiring follows User Story 2 to avoid conflicts in `TodoPage.tsx`.
- **User Story 4 (P1)**: Depends on User Stories 1 and 2, using the board actions and existing todo form/API integration.
- **User Story 5 (P1)**: Depends on User Story 1's todo cards and board; it can proceed alongside User Story 4 until page integration.
- **User Story 6 (P2)**: Depends on the API-backed todo list and board route from User Story 1.

### Parallel Opportunities

- Run T003 and T004 in parallel after T001.
- After User Story 1, T007 and T009 can run in parallel because they change separate component files.
- After User Story 3, the form/API edit work (T011) can be developed alongside the shared confirmation component and delete API work (T013) until they integrate into `TodoPage.tsx`.
- Complete page-level integrations T008 and T010 sequentially because both modify `TodoPage.tsx`.

## Parallel Execution Examples

### User Story 1

After T001, implement the independent card and column components in parallel: T003 and T004. Then complete T005 and T006 in dependency order.

### User Story 2

T007 can be developed in parallel with User Story 3's T009 after User Story 1. Complete T008 after T007 and the User Story 1 board integration.

### User Story 3

After User Story 1, T009 can run in parallel with User Story 2's T007. Complete T010 after T008 and T009 so the shared page integrations do not conflict.

## Implementation Strategy

### MVP First

1. Complete T001 and T002.
2. Complete User Story 1 (T003–T006) and validate the board independently.
3. Add User Story 2 (T007–T008), then User Story 3 (T009–T010) to deliver the full requested feature.

### Incremental Delivery

1. Establish shared API types and service functions.
2. Deliver the read-only board and its loading, empty, and error states.
3. Add todo creation and validate it independently.
4. Add drag-and-drop and accessible status selection, then validate persistence and rollback.
5. Add API-backed editing and deletion with failure recovery and confirmation.
6. Add a consistent solid title accent to the todo cards.
7. Run the final quickstart validation.
