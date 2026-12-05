from typing import Any

from app.dependencies.auth import get_current_user
from app.dependencies.database import get_database
from app.modules.users.controller import (
    edit_profile,
    get_workspace_users,
    read_profile,
)
from app.modules.users.schemas import UserRead, UserSummary, UserUpdate
from fastapi import APIRouter, Depends
from pymongo.database import Database

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[UserSummary])
def get_workspace_members(
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_current_user),
) -> list[UserSummary]:
    return get_workspace_users(database, user["workspace_id"])


@router.get("/me", response_model=UserRead)
def get_profile(user: dict[str, Any] = Depends(get_current_user)) -> UserRead:
    return read_profile(user)


@router.patch("/me", response_model=UserRead)
def update_profile(
    payload: UserUpdate,
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_current_user),
) -> UserRead:
    return edit_profile(database, user, payload)
