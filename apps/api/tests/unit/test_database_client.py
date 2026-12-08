from unittest.mock import Mock

import certifi
import pytest
from app.core import database


@pytest.mark.parametrize(
    ("mongo_uri", "expects_tls"),
    [
        ("mongodb://mongo:27017", False),
        ("mongodb://mongo:27017/?tls=true", True),
        ("mongodb+srv://cluster.mongodb.net/todo_api", True),
    ],
)
def test_create_mongo_client_enables_ca_file_only_for_tls_uris(
    monkeypatch: pytest.MonkeyPatch,
    mongo_uri: str,
    expects_tls: bool,
) -> None:
    mongo_client = Mock()
    monkeypatch.setattr(database.settings, "mongo_uri", mongo_uri)
    monkeypatch.setattr(database, "MongoClient", mongo_client)

    database.create_mongo_client()

    assert mongo_client.call_args.args == (mongo_uri,)
    options = mongo_client.call_args.kwargs
    assert options["serverSelectionTimeoutMS"] == 5000
    assert options["connectTimeoutMS"] == 5000
    if expects_tls:
        assert options["tlsCAFile"] == certifi.where()
    else:
        assert "tlsCAFile" not in options
