from typing import Any

from app.core.exceptions import AppError
from app.dependencies.auth import get_current_user
from app.modules.users.schemas import UserRole
from fastapi import Depends


def get_admin_user(
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    if user.get("role", UserRole.user) not in (UserRole.admin, UserRole.owner):
        raise AppError(403, "Administrator access is required.")
    return user


def get_owner_user(
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    if user.get("role") != UserRole.owner:
        raise AppError(403, "Workspace owner access is required.")
    return user
