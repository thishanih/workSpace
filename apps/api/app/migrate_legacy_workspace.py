"""Migrate pre-workspace data while the API and other writers are stopped."""

import argparse
from datetime import datetime, timezone

from app.core.config import settings
from app.core.database import create_mongo_client
from bson import ObjectId
from pymongo import ReturnDocument
from pymongo.database import Database

MIGRATION_ID = "legacy-workspace-v1"


def migrate_legacy_workspace(database: Database, owner_email: str) -> None:
    owner = database["users"].find_one({"email": owner_email.strip().lower()})
    if owner is None:
        raise ValueError("The specified legacy owner was not found.")

    marker = database["schema_migrations"].find_one({"_id": MIGRATION_ID})
    if marker and marker["owner_id"] != str(owner["_id"]):
        raise ValueError("This migration was already started with another owner.")
    workspace_id = marker["workspace_id"] if marker else str(ObjectId())
    if owner.get("workspace_id") not in (None, workspace_id):
        raise ValueError("The specified owner already belongs to another workspace.")

    eligible_users = list(
        database["users"].find(
            {
                "$or": [
                    {"workspace_id": {"$exists": False}},
                    {"workspace_id": workspace_id},
                ]
            },
            {"_id": 1},
        )
    )
    eligible_ids = [str(user["_id"]) for user in eligible_users]
    for collection, reference in (
        ("todos", "owner_id"),
        ("comments", "owner_id"),
        ("activities", "owner_id"),
        ("refresh_tokens", "user_id"),
    ):
        if database[collection].find_one(
            {"workspace_id": {"$exists": False}, reference: {"$nin": eligible_ids}}
        ):
            raise ValueError(f"Unmapped legacy {collection} documents require review.")

    marker = database["schema_migrations"].find_one_and_update(
        {"_id": MIGRATION_ID},
        {"$setOnInsert": {"workspace_id": workspace_id, "owner_id": str(owner["_id"])}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    workspace_id = marker["workspace_id"]
    now = datetime.now(timezone.utc)
    database["workspaces"].update_one(
        {"_id": ObjectId(workspace_id)},
        {
            "$setOnInsert": {
                "name": "Legacy Workspace",
                "status": "active",
                "created_at": now,
                "updated_at": now,
            }
        },
        upsert=True,
    )
    database["users"].update_many(
        {"workspace_id": {"$exists": False}},
        {"$set": {"workspace_id": workspace_id}},
    )
    database["users"].update_one(
        {"_id": owner["_id"], "workspace_id": workspace_id},
        {"$set": {"role": "owner"}},
    )
    for collection in ("todos", "comments", "activities", "refresh_tokens"):
        database[collection].update_many(
            {"workspace_id": {"$exists": False}},
            {"$set": {"workspace_id": workspace_id}},
        )
    database["schema_migrations"].update_one(
        {"_id": MIGRATION_ID}, {"$set": {"completed_at": now}}
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--owner-email", required=True)
    args = parser.parse_args()
    client = create_mongo_client()
    try:
        migrate_legacy_workspace(client[settings.mongo_database], args.owner_email)
    finally:
        client.close()


if __name__ == "__main__":
    main()
