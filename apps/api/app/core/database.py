from urllib.parse import parse_qs, urlsplit

import certifi
from app.core.config import settings
from pymongo import MongoClient
from pymongo.database import Database
from starlette.requests import Request


def create_mongo_client() -> MongoClient:
    uri = settings.mongo_uri
    parsed_uri = urlsplit(uri)
    uri_options = {
        name.lower(): values for name, values in parse_qs(parsed_uri.query).items()
    }
    tls_options: dict[str, int | str] = {}
    tls_setting = uri_options.get("tls", uri_options.get("ssl", ["false"]))[0]
    if parsed_uri.scheme.lower() == "mongodb+srv" or tls_setting.lower() == "true":
        tls_options["tlsCAFile"] = certifi.where()

    return MongoClient(
        uri,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000,
        **tls_options,
    )


def initialize_indexes(database: Database) -> None:
    database["users"].create_index("email", unique=True)
    database["users"].create_index("workspace_id")
    database["refresh_tokens"].create_index("expires_at", expireAfterSeconds=0)
    database["todos"].create_index(
        [("workspace_id", 1), ("owner_id", 1), ("created_at", -1)]
    )
    database["comments"].create_index(
        [("workspace_id", 1), ("todo_id", 1), ("created_at", -1)]
    )
    database["activities"].create_index(
        [("workspace_id", 1), ("owner_id", 1), ("created_at", -1)]
    )


def get_database(request: Request) -> Database:
    database = request.app.state.mongo_client[settings.mongo_database]
    if not request.app.state.indexes_initialized:
        with request.app.state.index_lock:
            if not request.app.state.indexes_initialized:
                initialize_indexes(database)
                request.app.state.indexes_initialized = True
    return database
