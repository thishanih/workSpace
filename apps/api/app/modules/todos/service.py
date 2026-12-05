import re
from datetime import datetime, timezone
from typing import Any

from app.core.exceptions import AppError
from app.modules.activities.service import record_activity
from app.modules.todos.models import COLLECTION_NAME
from app.modules.todos.schemas import TodoCreate, TodoRead, TodoUpdate
from app.utils.ids import parse_object_id
from app.utils.response import serialize_document
from bson import ObjectId
from pymongo import DESCENDING
from pymongo.database import Database


def _todo_reads(
    database: Database,
    documents: list[dict[str, Any]],
    workspace_id: str,
) -> list[TodoRead]:
    user_ids = {
        ObjectId(user_id)
        for document in documents
        for user_id in [
            document.get("owner_id"),
            *document.get("assignee_ids", []),
            document.get("assignee_id"),
        ]
        if user_id
    }
    users = {
        str(user["_id"]): {"id": str(user["_id"]), "name": user["name"]}
        for user in database["users"].find(
            {"_id": {"$in": list(user_ids)}, "workspace_id": workspace_id},
            {"name": 1},
        )
    }
    results = []
    for document in documents:
        todo = serialize_document(document)
        assignee_ids = list(
            dict.fromkeys(
                [
                    *todo.get("assignee_ids", []),
                    *([todo["assignee_id"]] if todo.get("assignee_id") else []),
                ]
            )
        )
        assignees = [
            users[assignee_id] for assignee_id in assignee_ids if assignee_id in users
        ]
        todo["creator"] = users.get(todo.get("owner_id"))
        todo["assignees"] = assignees
        results.append(TodoRead.model_validate(todo))
    return results


def _todo_read(
    database: Database, document: dict[str, Any], workspace_id: str
) -> TodoRead:
    return _todo_reads(database, [document], workspace_id)[0]


def get_owned_todo(
    database: Database,
    todo_id: str,
    owner_id: str,
    workspace_id: str,
) -> dict[str, Any]:
    object_id: ObjectId = parse_object_id(todo_id, "Todo")
    document = database[COLLECTION_NAME].find_one(
        {"_id": object_id, "owner_id": owner_id, "workspace_id": workspace_id}
    )
    if document is None:
        raise AppError(404, "Todo not found.")
    return document


def get_accessible_todo(
    database: Database,
    todo_id: str,
    user_id: str,
    workspace_id: str,
) -> dict[str, Any]:
    object_id: ObjectId = parse_object_id(todo_id, "Todo")
    document = database[COLLECTION_NAME].find_one(
        {
            "_id": object_id,
            "workspace_id": workspace_id,
            "$or": [
                {"owner_id": user_id},
                {"assignee_id": user_id},
                {"assignee_ids": user_id},
            ],
        }
    )
    if document is None:
        raise AppError(404, "Todo not found.")
    return document


def create_todo(
    database: Database,
    owner_id: str,
    payload: TodoCreate,
    workspace_id: str,
) -> TodoRead:
    assignee_ids, assignee_users = _resolve_assignees(
        database, payload.assignee_ids, workspace_id
    )
    now = datetime.now(timezone.utc)
    document = {
        "owner_id": owner_id,
        "workspace_id": workspace_id,
        **payload.model_dump(mode="json"),
        "assignee_ids": assignee_ids,
        "created_at": now,
        "updated_at": now,
    }
    result = database[COLLECTION_NAME].insert_one(document)
    document["_id"] = result.inserted_id
    todo_id = str(result.inserted_id)
    record_activity(
        database,
        workspace_id=workspace_id,
        owner_id=owner_id,
        actor_id=owner_id,
        todo_id=todo_id,
        action="created",
        entity_type="todo",
        entity_id=todo_id,
        summary=f"Created todo: {payload.title}",
    )
    if assignee_ids:
        assigned_emails = ", ".join(
            assignee_users[user_id]["email"] for user_id in assignee_ids
        )
        record_activity(
            database,
            workspace_id=workspace_id,
            owner_id=owner_id,
            actor_id=owner_id,
            todo_id=todo_id,
            action="assigned",
            entity_type="todo",
            entity_id=todo_id,
            summary=f"Assigned todo to {assigned_emails}: {payload.title}",
        )
    return _todo_read(database, document, workspace_id)


def list_todos(
    database: Database,
    owner_id: str,
    page: int,
    page_size: int,
    workspace_id: str,
    search: str | None = None,
) -> dict[str, Any]:
    collection = database[COLLECTION_NAME]
    query: dict[str, Any] = {
        "workspace_id": workspace_id,
        "$or": [
            {"owner_id": owner_id},
            {"assignee_id": owner_id},
            {"assignee_ids": owner_id},
        ],
    }
    search_term = (search or "").strip()
    if search_term:
        pattern = re.escape(search_term)
        query = {
            "$and": [
                query,
                {
                    "$or": [
                        {"title": {"$regex": pattern, "$options": "i"}},
                        {"description": {"$regex": pattern, "$options": "i"}},
                    ]
                },
            ]
        }
    offset = (page - 1) * page_size
    documents = list(
        collection.find(query)
        .sort("created_at", DESCENDING)
        .skip(offset)
        .limit(page_size)
    )
    return {
        "items": _todo_reads(database, documents, workspace_id),
        "page": page,
        "page_size": page_size,
        "total": collection.count_documents(query),
    }


def read_todo(
    database: Database, todo_id: str, owner_id: str, workspace_id: str
) -> TodoRead:
    return _todo_read(
        database,
        get_accessible_todo(database, todo_id, owner_id, workspace_id),
        workspace_id,
    )


def update_todo(
    database: Database,
    todo_id: str,
    actor_id: str,
    payload: TodoUpdate,
    is_admin: bool,
    workspace_id: str,
) -> TodoRead:
    object_id: ObjectId = parse_object_id(todo_id, "Todo")
    query: dict[str, Any] = {"_id": object_id, "workspace_id": workspace_id}
    if not is_admin:
        query["owner_id"] = actor_id
    document = database[COLLECTION_NAME].find_one(query)
    if document is None:
        raise AppError(404, "Todo not found.")
    changes = payload.model_dump(mode="json", exclude_unset=True)
    requested_assignee_ids = changes.pop("assignee_ids", None)
    assignments_changed = False
    assignee_users: dict[str, dict[str, Any]] = {}
    normalized_assignee_ids: list[str] = []
    if requested_assignee_ids is not None:
        normalized_assignee_ids, assignee_users = _resolve_assignees(
            database, requested_assignee_ids, workspace_id
        )
        current_assignee_ids = list(
            dict.fromkeys(
                [
                    *document.get("assignee_ids", []),
                    *([document["assignee_id"]] if document.get("assignee_id") else []),
                ]
            )
        )
        assignments_changed = current_assignee_ids != normalized_assignee_ids
        changes["assignee_ids"] = normalized_assignee_ids
    changes["updated_at"] = datetime.now(timezone.utc)
    update = {"$set": changes}
    if requested_assignee_ids is not None:
        update["$unset"] = {"assignee_id": ""}
    database[COLLECTION_NAME].update_one(
        query,
        update,
    )
    updated = database[COLLECTION_NAME].find_one(query)
    if updated is None:
        raise RuntimeError("The todo disappeared during an update.")
    if changes.keys() - {"updated_at", "assignee_ids"}:
        record_activity(
            database,
            workspace_id=workspace_id,
            owner_id=document["owner_id"],
            actor_id=actor_id,
            todo_id=todo_id,
            action="updated",
            entity_type="todo",
            entity_id=todo_id,
            summary=f"Updated todo: {updated['title']}",
        )
    if assignments_changed:
        if normalized_assignee_ids:
            assigned_emails = ", ".join(
                assignee_users[user_id]["email"] for user_id in normalized_assignee_ids
            )
            summary = f"Assigned todo to {assigned_emails}: {updated['title']}"
        else:
            summary = f"Cleared assignees for todo: {updated['title']}"
        record_activity(
            database,
            workspace_id=workspace_id,
            owner_id=document["owner_id"],
            actor_id=actor_id,
            todo_id=todo_id,
            action="assigned",
            entity_type="todo",
            entity_id=todo_id,
            summary=summary,
        )
    return _todo_read(database, updated, workspace_id)


def _resolve_assignees(
    database: Database,
    assignee_ids: list[str],
    workspace_id: str,
) -> tuple[list[str], dict[str, dict[str, Any]]]:
    user_object_ids = [
        parse_object_id(assignee_id, "User") for assignee_id in assignee_ids
    ]
    users = {
        str(user["_id"]): user
        for user in database["users"].find(
            {"_id": {"$in": user_object_ids}, "workspace_id": workspace_id}
        )
    }
    normalized_assignee_ids = [str(user_id) for user_id in user_object_ids]
    if any(user_id not in users for user_id in normalized_assignee_ids):
        raise AppError(404, "User not found.")
    return normalized_assignee_ids, users


def assign_todo(
    database: Database,
    todo_id: str,
    assignee_ids: list[str],
    actor_id: str,
    workspace_id: str,
) -> TodoRead:
    todo_object_id = parse_object_id(todo_id, "Todo")
    normalized_assignee_ids, users = _resolve_assignees(
        database, assignee_ids, workspace_id
    )

    query = {"_id": todo_object_id, "workspace_id": workspace_id}
    todo = database[COLLECTION_NAME].find_one(query)
    if todo is None:
        raise AppError(404, "Todo not found.")

    now = datetime.now(timezone.utc)
    database[COLLECTION_NAME].update_one(
        query,
        {
            "$set": {
                "assignee_ids": normalized_assignee_ids,
                "updated_at": now,
            },
            "$unset": {"assignee_id": ""},
        },
    )
    updated = database[COLLECTION_NAME].find_one(query)
    if updated is None:
        raise RuntimeError("The todo disappeared during an assignment.")
    assigned_emails = ", ".join(
        users[user_id]["email"] for user_id in normalized_assignee_ids
    )
    record_activity(
        database,
        workspace_id=workspace_id,
        owner_id=todo["owner_id"],
        actor_id=actor_id,
        todo_id=todo_id,
        action="assigned",
        entity_type="todo",
        entity_id=todo_id,
        summary=f"Assigned todo to {assigned_emails}: {todo['title']}",
    )
    return _todo_read(database, updated, workspace_id)


def delete_todo(
    database: Database, todo_id: str, owner_id: str, workspace_id: str
) -> None:
    document = get_owned_todo(database, todo_id, owner_id, workspace_id)
    database[COLLECTION_NAME].delete_one(
        {"_id": document["_id"], "owner_id": owner_id, "workspace_id": workspace_id}
    )
    database["comments"].delete_many(
        {"todo_id": todo_id, "owner_id": owner_id, "workspace_id": workspace_id}
    )
    record_activity(
        database,
        workspace_id=workspace_id,
        owner_id=owner_id,
        actor_id=owner_id,
        todo_id=todo_id,
        action="deleted",
        entity_type="todo",
        entity_id=todo_id,
        summary=f"Deleted todo: {document['title']}",
    )
