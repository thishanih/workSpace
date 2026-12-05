import mongomock
import pytest
from app.migrate_legacy_workspace import migrate_legacy_workspace
from bson import ObjectId


def test_legacy_migration_is_repeatable_and_preserves_existing_references() -> None:
    database = mongomock.MongoClient()["migration"]
    owner_id, member_id = ObjectId(), ObjectId()
    database["users"].insert_many(
        [
            {"_id": owner_id, "email": "owner@example.com", "role": "admin"},
            {"_id": member_id, "email": "member@example.com", "role": "user"},
        ]
    )
    database["todos"].insert_one(
        {"owner_id": str(owner_id), "assignee_ids": [str(member_id)]}
    )
    database["comments"].insert_one({"owner_id": str(owner_id)})
    database["activities"].insert_one({"owner_id": str(owner_id)})
    database["refresh_tokens"].insert_one({"user_id": str(owner_id)})

    migrate_legacy_workspace(database, "owner@example.com")
    migrate_legacy_workspace(database, "owner@example.com")

    owner = database["users"].find_one({"_id": owner_id})
    workspace_id = owner["workspace_id"]
    assert owner["role"] == "owner"
    assert (
        database["users"].find_one({"_id": member_id})["workspace_id"] == workspace_id
    )
    assert database["workspaces"].count_documents({}) == 1
    assert (
        database["workspaces"].find_one({"_id": ObjectId(workspace_id)})["status"]
        == "active"
    )
    for collection in ("todos", "comments", "activities", "refresh_tokens"):
        assert database[collection].find_one({})["workspace_id"] == workspace_id
    assert database["todos"].find_one({})["assignee_ids"] == [str(member_id)]
    with pytest.raises(ValueError):
        migrate_legacy_workspace(database, "member@example.com")


def test_legacy_migration_rejects_unmapped_records_without_mutating_data() -> None:
    database = mongomock.MongoClient()["migration"]
    database["users"].insert_one({"email": "owner@example.com"})
    database["todos"].insert_one({"owner_id": str(ObjectId())})

    with pytest.raises(ValueError, match="Unmapped legacy todos"):
        migrate_legacy_workspace(database, "owner@example.com")

    assert database["workspaces"].count_documents({}) == 0
    assert "workspace_id" not in database["users"].find_one({})


def test_legacy_migration_resumes_a_partially_migrated_workspace() -> None:
    database = mongomock.MongoClient()["migration"]
    owner_id, member_id, workspace_id = ObjectId(), ObjectId(), ObjectId()
    database["users"].insert_many(
        [
            {
                "_id": owner_id,
                "email": "owner@example.com",
                "workspace_id": str(workspace_id),
            },
            {"_id": member_id, "email": "member@example.com"},
        ]
    )
    database["schema_migrations"].insert_one(
        {
            "_id": "legacy-workspace-v1",
            "owner_id": str(owner_id),
            "workspace_id": str(workspace_id),
        }
    )
    database["todos"].insert_one({"owner_id": str(owner_id)})

    migrate_legacy_workspace(database, "owner@example.com")

    assert database["users"].find_one({"_id": member_id})["workspace_id"] == str(
        workspace_id
    )
    assert database["todos"].find_one({})["workspace_id"] == str(workspace_id)
    assert database["workspaces"].count_documents({}) == 1
