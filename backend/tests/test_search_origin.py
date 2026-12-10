import httpx
import pytest


@pytest.mark.parametrize("origins", [
    [],
    ["null"],
    ["https://external.test"],
    ["http://localhost:3001"],
    ["https://localhost:3000"],
    ["http://127.0.0.1:3000"],
    ["http://localhost:3000/"],
    ["http://localhost:3000, http://localhost:3000"],
    ["http://localhost:3000", "http://localhost:3000"],
])
def test_origin_rejected_without_side_effects(api, origins):
    response = api.request("POST", json={"q": "fixture"}, headers=[("Origin", origin) for origin in origins])
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "search_origin_forbidden"
    assert response.headers["cache-control"] == "no-store"
    assert not api.calls
    assert not api.settings.quota_path.exists()


@pytest.mark.parametrize(("method", "path", "content", "media", "status"), [
    ("GET", "/api/videos/search?q=fixture", None, None, 405),
    ("POST", "/api/videos/search", "{", "application/json", 422),
    ("POST", "/api/videos/search", '{"q":"fixture"}', "text/plain", 415),
    ("POST", "/api/videos/search", '{"q":"fixture","published_after":1700000000}', "application/json", 422),
    ("POST", "/api/videos/search?q=fixture", '{"q":"fixture"}', "application/json", 422),
])
def test_bad_request_rejected_without_side_effects(api, method, path, content, media, status):
    headers = {"Origin": "http://localhost:3000"}
    if media:
        headers["Content-Type"] = media
    response = api.request(method, path, content=content, headers=headers)
    assert response.status_code == status
    if status == 405:
        assert response.headers["allow"] == "POST"
    assert response.headers["cache-control"] == "no-store"
    assert not api.calls
    assert not api.settings.quota_path.exists()


def test_wrong_origin_cannot_continue_or_change_existing_quota(api):
    api.handler = lambda request: httpx.Response(200, json={"items": [], "nextPageToken": "next"})
    first = api.search({"q": "fixture"}).json()
    quota = api.settings.quota_path.read_bytes()
    response = api.request("POST", headers={"Origin": "https://external.test"}, json={
        "q": "fixture", "page_token": first["next_page_token"], "page_signature": first["next_page_signature"],
    })
    assert response.status_code == 403
    assert len(api.calls) == 1
    assert api.settings.quota_path.read_bytes() == quota
