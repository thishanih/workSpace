from typing import Any

from app.dependencies.authorization import get_admin_user
from app.dependencies.database import get_database
from app.modules.auth.controller import login, logout, refresh, register
from app.modules.auth.schemas import (
    LoginRequest,
    MemberRegisterRequest,
    RefreshRequest,
    RegisterRequest,
    TokenResponse,
)
from app.modules.auth.service import register_member
from app.modules.users.schemas import UserRead
from fastapi import APIRouter, Depends, status
from pymongo.database import Database

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_endpoint(
    payload: RegisterRequest,
    database: Database = Depends(get_database),
) -> TokenResponse:
    return register(database, payload)


@router.post("/register/member", response_model=UserRead, status_code=201)
def register_member_endpoint(
    payload: MemberRegisterRequest,
    database: Database = Depends(get_database),
    user: dict[str, Any] = Depends(get_admin_user),
) -> UserRead:
    return register_member(database, payload, user)


@router.post("/login", response_model=TokenResponse)
def login_endpoint(
    payload: LoginRequest,
    database: Database = Depends(get_database),
) -> TokenResponse:
    return login(database, payload)


@router.post("/refresh", response_model=TokenResponse)
def refresh_endpoint(
    payload: RefreshRequest,
    database: Database = Depends(get_database),
) -> TokenResponse:
    return refresh(database, payload)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout_endpoint(
    payload: RefreshRequest,
    database: Database = Depends(get_database),
) -> None:
    logout(database, payload)
