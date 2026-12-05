from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRole(str, Enum):
    user = "user"
    admin = "admin"
    owner = "owner"


class UserRead(BaseModel):
    id: str
    email: EmailStr
    name: str
    role: UserRole = UserRole.user
    workspace_id: str
    created_at: datetime


class UserSummary(BaseModel):
    id: str
    name: str


class UserUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
