"""ASGI de recette : dépendances FastAPI remplacées avant tout appel amont."""

import os
from pathlib import Path

import httpx

from app.config import Settings, get_settings
from app.main import app
from app.routes.videos import get_http_client
from app.youtube import BASE_URL

def baseline_settings():
    return Settings(
        api_key="baseline-fixture",
        quota_path=Path(os.environ["BASELINE_QUOTA_PATH"]),
        allowed_search_origins=(Path(os.environ["BASELINE_ORIGIN_PATH"]).read_text(),),
    )

first_id = "baseline-a"
second_id = "baseline-b"
token = "baseline-next"


def youtube_fixture(request: httpx.Request) -> httpx.Response:
    endpoint = str(request.url.copy_with(query=None)).removeprefix(BASE_URL)
    if endpoint == "search":
        assert request.url.params["q"] == "baseline"
        continuation = request.url.params.get("pageToken")
        assert continuation in (None, token)
        ids = [first_id] if continuation is None else [first_id, second_id]
        return httpx.Response(200, json={
            "items": [{"id": {"videoId": identifier}} for identifier in ids],
            "nextPageToken": token if continuation is None else "unused-third-page",
        })
    if endpoint == "videos":
        videos = []
        for identifier in request.url.params["id"].split(","):
            assert identifier in (first_id, second_id)
            videos.append({
                "id": identifier,
                "snippet": {"title": identifier, "publishedAt": "2026-01-02T00:00:00Z" if identifier == second_id else None},
                "statistics": {"viewCount": "0"},
            })
        return httpx.Response(200, json={"items": videos})
    raise AssertionError("Requête inattendue vers le transport simulé")


async def mocked_client():
    async with httpx.AsyncClient(transport=httpx.MockTransport(youtube_fixture), trust_env=False) as client:
        yield client


app.dependency_overrides[get_settings] = baseline_settings
app.dependency_overrides[get_http_client] = mocked_client
