from datetime import datetime, timezone
from typing import Any

from app.modules.users.models import COLLECTION_NAME
from app.modules.users.schemas import UserRead, UserRole, UserSummary, UserUpdate
from bson import ObjectId
from pymongo.database import Database


def get_user(user: dict[str, Any]) -> UserRead:
    return UserRead(
        id=str(user["_id"]),
        email=user["email"],
        name=user["name"],
        role=user.get("role", UserRole.user),
        workspace_id=user["workspace_id"],
        created_at=user["created_at"],
    )


def list_workspace_users(database: Database, workspace_id: str) -> list[UserSummary]:
    users = (
        database[COLLECTION_NAME]
        .find(
            {"workspace_id": workspace_id},
            {"name": 1},
        )
        .sort("name", 1)
    )
    return [UserSummary(id=str(user["_id"]), name=user["name"]) for user in users]


def update_user(
    database: Database,
    user: dict[str, Any],
    payload: UserUpdate,
) -> UserRead:
    database[COLLECTION_NAME].update_one(
        {"_id": ObjectId(user["_id"])},
        {"$set": {"name": payload.name, "updated_at": datetime.now(timezone.utc)}},
    )
    updated_user = database[COLLECTION_NAME].find_one({"_id": user["_id"]})
    if updated_user is None:
        raise RuntimeError("The authenticated user disappeared during an update.")
    return get_user(updated_user)
