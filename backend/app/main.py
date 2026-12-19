"""
AgentX FastAPI application entry point.
"""
from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.logging import configure_logging, get_logger
from app.db.base import engine, Base

# Import all models so SQLAlchemy discovers them
import app.db.models.user       # noqa
import app.db.models.task       # noqa
import app.db.models.memory     # noqa
import app.db.models.agent      # noqa
import app.db.models.observability  # noqa

from app.api.routes import auth, tasks, agents, documents, analytics, memory, observability
from app.api.routes.websocket import router as ws_router

configure_logging(debug=settings.DEBUG)
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Auto-create all tables (SQLite dev mode / first run)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    # Ensure upload directory exists
    Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    logger.info("agentx_startup", env=settings.APP_ENV)
    yield
    await engine.dispose()
    logger.info("agentx_shutdown")


app = FastAPI(
    title="AgentX API",
    description="Autonomous Multi-Agent AI System — Backend API",
    version="1.0.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    lifespan=lifespan,
)

# ── Middleware ─────────────────────────────────────────────────────────────────
# Allow all origins — specific origins can be set via ALLOWED_ORIGINS env var
cors_origins = settings.ALLOWED_ORIGINS if settings.ALLOWED_ORIGINS else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)


# ── Global exception handler ───────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("unhandled_exception", path=str(request.url), error=str(exc))
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error.", "type": type(exc).__name__},
    )


# ── Routers ────────────────────────────────────────────────────────────────────
API_PREFIX = "/api/v1"
app.include_router(auth.router,          prefix=API_PREFIX)
app.include_router(tasks.router,         prefix=API_PREFIX)
app.include_router(agents.router,        prefix=API_PREFIX)
app.include_router(documents.router,     prefix=API_PREFIX)
app.include_router(analytics.router,     prefix=API_PREFIX)
app.include_router(memory.router,        prefix=API_PREFIX)
app.include_router(observability.router, prefix=API_PREFIX)
app.include_router(ws_router)


# ── Health check ───────────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy", "app": settings.APP_NAME, "version": "1.0.0"}


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "AgentX – Autonomous Multi-Agent AI System",
        "docs": "/docs",
        "health": "/health",
    }
