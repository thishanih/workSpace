from typing import Any

from app.modules.users.schemas import UserRead, UserSummary, UserUpdate
from app.modules.users.service import get_user, list_workspace_users, update_user
from pymongo.database import Database


def read_profile(user: dict[str, Any]) -> UserRead:
    return get_user(user)


def get_workspace_users(database: Database, workspace_id: str) -> list[UserSummary]:
    return list_workspace_users(database, workspace_id)


def edit_profile(
    database: Database,
    user: dict[str, Any],
    payload: UserUpdate,
) -> UserRead:
    return update_user(database, user, payload)
