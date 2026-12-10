"""
Integration tests for FastAPI endpoints.
Uses an in-memory SQLite database via TestClient.
"""
import pytest
from httpx import AsyncClient, ASGITransport
from unittest.mock import AsyncMock, patch, MagicMock

# Configure test environment before importing app
import os
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["SYNC_DATABASE_URL"] = "sqlite:///:memory:"
os.environ["JWT_SECRET_KEY"] = "test-secret-key"
os.environ["APP_SECRET_KEY"] = "test-app-secret"
os.environ["OPENROUTER_API_KEY"] = "test-key"
os.environ["REDIS_URL"] = "redis://localhost:6379/0"


@pytest.fixture
async def async_client():
    from app.main import app
    from app.db.base import engine, Base
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.mark.asyncio
async def test_health_check(async_client):
    response = await async_client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["app"] == "AgentX"


@pytest.mark.asyncio
async def test_register_user(async_client):
    response = await async_client.post("/api/v1/auth/register", json={
        "email": "test@example.com",
        "username": "testuser",
        "password": "TestPass123",
        "full_name": "Test User",
    })
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "test@example.com"
    assert data["username"] == "testuser"
    assert "hashed_password" not in data


@pytest.mark.asyncio
async def test_register_duplicate_email(async_client):
    payload = {"email": "dupe@example.com", "username": "user1", "password": "TestPass123"}
    await async_client.post("/api/v1/auth/register", json=payload)
    response = await async_client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 409


@pytest.mark.asyncio
async def test_login_success(async_client):
    # Register first
    await async_client.post("/api/v1/auth/register", json={
        "email": "login@example.com", "username": "loginuser", "password": "TestPass123"
    })
    response = await async_client.post("/api/v1/auth/login", json={
        "email": "login@example.com", "password": "TestPass123"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_login_wrong_password(async_client):
    await async_client.post("/api/v1/auth/register", json={
        "email": "wrong@example.com", "username": "wronguser", "password": "TestPass123"
    })
    response = await async_client.post("/api/v1/auth/login", json={
        "email": "wrong@example.com", "password": "WrongPassword1"
    })
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_me_endpoint(async_client):
    # Register and login
    await async_client.post("/api/v1/auth/register", json={
        "email": "me@example.com", "username": "meuser", "password": "TestPass123"
    })
    login_resp = await async_client.post("/api/v1/auth/login", json={
        "email": "me@example.com", "password": "TestPass123"
    })
    token = login_resp.json()["access_token"]

    response = await async_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert response.json()["email"] == "me@example.com"


@pytest.mark.asyncio
async def test_create_task_requires_auth(async_client):
    response = await async_client.post("/api/v1/tasks/", json={"title": "Test task"})
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_create_task_authenticated(async_client):
    # Register + login
    await async_client.post("/api/v1/auth/register", json={
        "email": "task@example.com", "username": "taskuser", "password": "TestPass123"
    })
    login = await async_client.post("/api/v1/auth/login", json={
        "email": "task@example.com", "password": "TestPass123"
    })
    token = login.json()["access_token"]

    with patch("app.api.routes.tasks._run_task_bg", new_callable=AsyncMock):
        response = await async_client.post(
            "/api/v1/tasks/",
            json={"title": "Research the latest AI papers", "priority": "high"},
            headers={"Authorization": f"Bearer {token}"},
        )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Research the latest AI papers"
    assert data["status"] == "pending"


@pytest.mark.asyncio
async def test_list_tasks(async_client):
    await async_client.post("/api/v1/auth/register", json={
        "email": "list@example.com", "username": "listuser", "password": "TestPass123"
    })
    login = await async_client.post("/api/v1/auth/login", json={
        "email": "list@example.com", "password": "TestPass123"
    })
    token = login.json()["access_token"]

    response = await async_client.get(
        "/api/v1/tasks/",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data


@pytest.mark.asyncio
async def test_weak_password_rejected(async_client):
    response = await async_client.post("/api/v1/auth/register", json={
        "email": "weak@example.com", "username": "weakuser", "password": "password"
    })
    assert response.status_code == 422  # Validation error


@pytest.mark.asyncio
async def test_analytics_dashboard(async_client):
    await async_client.post("/api/v1/auth/register", json={
        "email": "analytics@example.com", "username": "analyticsuser", "password": "TestPass123"
    })
    login = await async_client.post("/api/v1/auth/login", json={
        "email": "analytics@example.com", "password": "TestPass123"
    })
    token = login.json()["access_token"]

    response = await async_client.get(
        "/api/v1/analytics/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "total_tasks" in data
    assert "success_rate" in data
