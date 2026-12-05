from typing import Any

from app.modules.comments.schemas import CommentCreate, CommentRead, CommentUpdate
from app.modules.comments.service import (
    create_comment,
    delete_comment,
    list_comments,
    update_comment,
)
from pymongo.database import Database


def add_comment(
    database: Database,
    todo_id: str,
    owner_id: str,
    payload: CommentCreate,
    workspace_id: str,
) -> CommentRead:
    return create_comment(database, todo_id, owner_id, payload, workspace_id)


def get_comments(
    database: Database,
    todo_id: str,
    owner_id: str,
    page: int,
    page_size: int,
    workspace_id: str,
) -> dict[str, Any]:
    return list_comments(database, todo_id, owner_id, page, page_size, workspace_id)


def edit_comment(
    database: Database,
    todo_id: str,
    comment_id: str,
    owner_id: str,
    payload: CommentUpdate,
    workspace_id: str,
) -> CommentRead:
    return update_comment(
        database,
        todo_id,
        comment_id,
        owner_id,
        payload,
        workspace_id,
    )


def remove_comment(
    database: Database,
    todo_id: str,
    comment_id: str,
    owner_id: str,
    workspace_id: str,
) -> None:
    delete_comment(database, todo_id, comment_id, owner_id, workspace_id)
