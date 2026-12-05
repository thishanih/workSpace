from datetime import datetime, timezone
from typing import Any

from app.core.exceptions import AppError
from app.modules.users.schemas import UserRole
from app.modules.workspaces.schemas import WorkspaceRead
from bson import ObjectId
from pymongo import ReturnDocument
from pymongo.database import Database

COLLECTION_NAME = "workspaces"


def workspace_for_user(database: Database, user: dict[str, Any]) -> dict[str, Any]:
    workspace_id = user.get("workspace_id")
    if not isinstance(workspace_id, str) or not ObjectId.is_valid(workspace_id):
        raise AppError(403, "Workspace is unavailable.")
    workspace = database[COLLECTION_NAME].find_one({"_id": ObjectId(workspace_id)})
    if workspace is None:
        raise AppError(403, "Workspace is unavailable.")
    return workspace


def require_workspace_access(
    database: Database, user: dict[str, Any], *, allow_deactivated_owner: bool = False
) -> dict[str, Any]:
    workspace = workspace_for_user(database, user)
    if workspace.get("status") == "active":
        return workspace
    if (
        workspace.get("status") == "deactivated"
        and allow_deactivated_owner
        and user.get("role") == UserRole.owner
    ):
        return workspace
    raise AppError(403, "Workspace is inactive or deleted.")


def workspace_read(workspace: dict[str, Any]) -> WorkspaceRead:
    return WorkspaceRead(
        id=str(workspace["_id"]),
        name=workspace["name"],
        status=workspace["status"],
        created_at=workspace["created_at"],
        updated_at=workspace["updated_at"],
    )


def update_workspace(
    database: Database,
    user: dict[str, Any],
    *,
    changes: dict[str, Any],
    allowed_statuses: list[str],
) -> WorkspaceRead:
    workspace_id = ObjectId(user["workspace_id"])
    updated = database[COLLECTION_NAME].find_one_and_update(
        {"_id": workspace_id, "status": {"$in": allowed_statuses}},
        {"$set": {**changes, "updated_at": datetime.now(timezone.utc)}},
        return_document=ReturnDocument.AFTER,
    )
    if updated is None:
        raise AppError(403, "Workspace is inactive or deleted.")
    return workspace_read(updated)
