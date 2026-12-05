from typing import Literal

from app.modules.users.schemas import UserRead
from pydantic import BaseModel, EmailStr, Field, field_validator


class AccountRequest(BaseModel):
    email: EmailStr
    name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).lower()


class RegisterRequest(AccountRequest):
    workspace_name: str = Field(min_length=1, max_length=100)

    @field_validator("workspace_name", mode="before")
    @classmethod
    def strip_workspace_name(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class MemberRegisterRequest(AccountRequest):
    role: Literal["user", "admin"] = "user"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).lower()


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=1)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserRead
