"""
WebSocket route for real-time task execution updates.
Clients connect to /ws/tasks/{task_id} to receive live progress events.
"""
from __future__ import annotations

import asyncio
import json
from typing import Dict, Set

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.core.logging import get_logger

logger = get_logger(__name__)
router = APIRouter(tags=["WebSocket"])

# In-memory connection registry: task_id -> set of connected websockets
_connections: Dict[str, Set[WebSocket]] = {}


async def broadcast(task_id: str, event: dict) -> None:
    """Broadcast an event to all WebSocket clients watching a task."""
    sockets = _connections.get(task_id, set())
    dead = set()
    for ws in sockets:
        try:
            await ws.send_text(json.dumps(event))
        except Exception:
            dead.add(ws)
    _connections[task_id] = sockets - dead


@router.websocket("/ws/tasks/{task_id}")
async def task_websocket(websocket: WebSocket, task_id: str):
    await websocket.accept()
    logger.info("ws_connected", task_id=task_id)

    if task_id not in _connections:
        _connections[task_id] = set()
    _connections[task_id].add(websocket)

    try:
        # Send a welcome handshake
        await websocket.send_text(json.dumps({
            "type": "connected",
            "task_id": task_id,
            "message": "Subscribed to task updates.",
        }))

        # Keep connection alive; updates are pushed by broadcast()
        while True:
            data = await websocket.receive_text()
            # Echo ping/pong
            if data == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))
    except WebSocketDisconnect:
        logger.info("ws_disconnected", task_id=task_id)
    finally:
        _connections.get(task_id, set()).discard(websocket)
