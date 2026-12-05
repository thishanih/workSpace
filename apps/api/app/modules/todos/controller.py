from typing import Any

from app.modules.todos.schemas import (
    TodoAssigneeUpdate,
    TodoCreate,
    TodoRead,
    TodoUpdate,
)
from app.modules.todos.service import (
    assign_todo,
    create_todo,
    delete_todo,
    list_todos,
    read_todo,
    update_todo,
)
from pymongo.database import Database


def add_todo(
    database: Database,
    owner_id: str,
    payload: TodoCreate,
    workspace_id: str,
) -> TodoRead:
    return create_todo(database, owner_id, payload, workspace_id)


def get_todos(
    database: Database,
    owner_id: str,
    page: int,
    page_size: int,
    workspace_id: str,
    search: str | None = None,
) -> dict[str, Any]:
    return list_todos(database, owner_id, page, page_size, workspace_id, search)


def get_todo(
    database: Database, todo_id: str, owner_id: str, workspace_id: str
) -> TodoRead:
    return read_todo(database, todo_id, owner_id, workspace_id)


def edit_todo(
    database: Database,
    todo_id: str,
    actor_id: str,
    payload: TodoUpdate,
    is_admin: bool,
    workspace_id: str,
) -> TodoRead:
    return update_todo(database, todo_id, actor_id, payload, is_admin, workspace_id)


def assign_todo_to_user(
    database: Database,
    todo_id: str,
    actor_id: str,
    payload: TodoAssigneeUpdate,
    workspace_id: str,
) -> TodoRead:
    return assign_todo(database, todo_id, payload.assignee_ids, actor_id, workspace_id)


def remove_todo(
    database: Database, todo_id: str, owner_id: str, workspace_id: str
) -> None:
    delete_todo(database, todo_id, owner_id, workspace_id)
