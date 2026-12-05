from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class TodoStatus(str, Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"


class TodoCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    status: TodoStatus = TodoStatus.pending
    assignee_ids: list[str] = Field(default_factory=list)

    @field_validator("assignee_ids")
    @classmethod
    def require_unique_assignees(cls, value: list[str]) -> list[str]:
        if len({assignee_id.lower() for assignee_id in value}) != len(value):
            raise ValueError("Assignee IDs must be unique.")
        return value


class TodoUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    status: TodoStatus | None = None
    assignee_ids: list[str] = Field(default_factory=list)

    @field_validator("title", "status", mode="before")
    @classmethod
    def disallow_null_updates(cls, value: object) -> object:
        if value is None:
            raise ValueError("This field cannot be null.")
        return value

    @field_validator("assignee_ids")
    @classmethod
    def require_unique_assignees(cls, value: list[str]) -> list[str]:
        if len({assignee_id.lower() for assignee_id in value}) != len(value):
            raise ValueError("Assignee IDs must be unique.")
        return value

    @model_validator(mode="after")
    def require_update(self) -> "TodoUpdate":
        if not self.model_fields_set:
            raise ValueError("Provide at least one field to update.")
        return self


class TodoAssigneeUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    assignee_ids: list[str] = Field(min_length=1)

    @model_validator(mode="after")
    def require_unique_assignees(self) -> "TodoAssigneeUpdate":
        if len({assignee_id.lower() for assignee_id in self.assignee_ids}) != len(
            self.assignee_ids
        ):
            raise ValueError("Assignee IDs must be unique.")
        return self


class TodoAssigneeRead(BaseModel):
    id: str
    name: str


class TodoCreatorRead(BaseModel):
    id: str
    name: str


class TodoRead(BaseModel):
    id: str
    creator: TodoCreatorRead | None = None
    assignees: list[TodoAssigneeRead] = Field(default_factory=list)
    title: str
    description: str | None
    status: TodoStatus
    created_at: datetime
    updated_at: datetime
