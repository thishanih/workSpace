from typing import Any

from app.dependencies.auth import get_current_user
from app.dependencies.database import get_database
from app.modules.todos.controller import (
    add_todo,
    assign_todo_to_user,
    edit_todo,
    get_todo,
    get_todos,
    remove_todo,
)
from app.modules.todos.schemas import (
    TodoAssigneeUpdate,
    TodoCreate,
    TodoRead,
    TodoUpdate,
)
from app.modules.users.schemas import UserRole
from app.utils.validation import PageNumber, PageSize
from fastapi import APIRouter, Depends, Response, status
from pymongo.database import Database

router = APIRouter(prefix="/todos", tags=["todos"])


@router.post("", response_model=TodoRead, status_code=status.HTTP_201_CREATED)
def create_todo(
    payload: TodoCreate,
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_current_user),
) -> TodoRead:
    return add_todo(database, str(user["_id"]), payload, user["workspace_id"])


@router.get("")
def list_todos(
    page: PageNumber = 1,
    page_size: PageSize = 20,
    search: str | None = None,
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    return get_todos(
        database, str(user["_id"]), page, page_size, user["workspace_id"], search
    )


@router.get("/{todo_id}", response_model=TodoRead)
def get_todo_by_id(
    todo_id: str,
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_current_user),
) -> TodoRead:
    return get_todo(database, todo_id, str(user["_id"]), user["workspace_id"])


@router.patch("/{todo_id}", response_model=TodoRead)
def update_todo_by_id(
    todo_id: str,
    payload: TodoUpdate,
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_current_user),
) -> TodoRead:
    return edit_todo(
        database,
        todo_id,
        str(user["_id"]),
        payload,
        user.get("role", UserRole.user) in (UserRole.admin, UserRole.owner),
        user["workspace_id"],
    )


@router.put("/{todo_id}/assignee", response_model=TodoRead)
def assign_todo_to_user_by_id(
    todo_id: str,
    payload: TodoAssigneeUpdate,
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_current_user),
) -> TodoRead:
    return assign_todo_to_user(
        database, todo_id, str(user["_id"]), payload, user["workspace_id"]
    )


@router.delete("/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_todo_by_id(
    todo_id: str,
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_current_user),
) -> Response:
    remove_todo(database, todo_id, str(user["_id"]), user["workspace_id"])
    return Response(status_code=status.HTTP_204_NO_CONTENT)
