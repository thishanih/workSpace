from typing import Any

from app.dependencies.authorization import get_admin_user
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
    user: dict[str, Any],
) -> TodoRead:
    if payload.assignee_ids:
        get_admin_user(user)
    return create_todo(database, owner_id, payload)


def get_todos(
    database: Database,
    owner_id: str,
    page: int,
    page_size: int,
    search: str | None = None,
) -> dict[str, Any]:
    return list_todos(database, owner_id, page, page_size, search)


def get_todo(database: Database, todo_id: str, owner_id: str) -> TodoRead:
    return read_todo(database, todo_id, owner_id)


def edit_todo(
    database: Database,
    todo_id: str,
    actor_id: str,
    payload: TodoUpdate,
    is_admin: bool,
) -> TodoRead:
    return update_todo(database, todo_id, actor_id, payload, is_admin)


def assign_todo_to_user(
    database: Database,
    todo_id: str,
    actor_id: str,
    payload: TodoAssigneeUpdate,
) -> TodoRead:
    return assign_todo(database, todo_id, payload.assignee_ids, actor_id)


def remove_todo(database: Database, todo_id: str, owner_id: str) -> None:
    delete_todo(database, todo_id, owner_id)
