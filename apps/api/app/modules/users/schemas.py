from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRole(str, Enum):
    user = "user"
    admin = "admin"


class UserRead(BaseModel):
    id: str
    email: EmailStr
    name: str
    role: UserRole = UserRole.user
    created_at: datetime


class UserUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
