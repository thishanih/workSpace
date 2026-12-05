from typing import Any

from app.dependencies.auth import get_reactivation_owner
from app.dependencies.authorization import get_admin_user, get_owner_user
from app.dependencies.database import get_database
from app.modules.workspaces.schemas import WorkspaceRead, WorkspaceUpdate
from app.modules.workspaces.service import (
    update_workspace,
    workspace_for_user,
    workspace_read,
)
from fastapi import APIRouter, Depends
from pymongo.database import Database

router = APIRouter(prefix="/workspaces", tags=["workspaces"])


@router.get("/me", response_model=WorkspaceRead)
def read_workspace(
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_admin_user),
) -> WorkspaceRead:
    return workspace_read(workspace_for_user(database, user))


@router.patch("/me", response_model=WorkspaceRead)
def rename_workspace(
    payload: WorkspaceUpdate,
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_admin_user),
) -> WorkspaceRead:
    return update_workspace(
        database, user, changes={"name": payload.name}, allowed_statuses=["active"]
    )


@router.post("/me/deactivate", response_model=WorkspaceRead)
def deactivate_workspace(
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_owner_user),
) -> WorkspaceRead:
    return update_workspace(
        database, user, changes={"status": "deactivated"}, allowed_statuses=["active"]
    )


@router.post("/me/reactivate", response_model=WorkspaceRead)
def reactivate_workspace(
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_reactivation_owner),
) -> WorkspaceRead:
    return update_workspace(
        database,
        user,
        changes={"status": "active"},
        allowed_statuses=["active", "deactivated"],
    )


@router.delete("/me", response_model=WorkspaceRead)
def delete_workspace(
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_owner_user),
) -> WorkspaceRead:
    return update_workspace(
        database, user, changes={"status": "deleted"}, allowed_statuses=["active"]
    )
