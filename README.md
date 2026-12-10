# AgentX – Autonomous Multi-Agent AI System

> A production-quality, research-oriented Final Year Project demonstrating advanced Multi-Agent AI, LangGraph orchestration, Retrieval-Augmented Generation, and Full-Stack Engineering.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Technology Stack](#3-technology-stack)
4. [AI Agents](#4-ai-agents)
5. [Key Features](#5-key-features)
6. [Project Structure](#6-project-structure)
7. [Quick Start](#7-quick-start)
8. [Environment Variables](#8-environment-variables)
9. [Database Setup](#9-database-setup)
10. [Running the Application](#10-running-the-application)
11. [Running Tests](#11-running-tests)
12. [API Reference](#12-api-reference)
13. [Dashboard Pages](#13-dashboard-pages)
14. [FYP Documentation Notes](#14-fyp-documentation-notes)

---

## 1. Project Overview

AgentX is an autonomous multi-agent AI platform where seven specialized AI agents collaborate to understand user requests, plan tasks, conduct web research, generate code, analyse data, produce content, and verify results. It operates like an AI workforce rather than a basic chatbot.

**Core idea:** A user submits a natural-language task. The Manager Agent creates an execution plan. LangGraph routes the task through the right agents in order. The QA Agent verifies the final output. All results are persisted and surfaced through a modern React dashboard.

---

## 2. System Architecture

```
User Request
     │
     ▼
Manager Agent  ◄── Analyses intent, creates JSON execution plan
     │
     ▼
LangGraph State Machine
     │
     ├─► Research Agent    (Tavily web search + synthesis)
     ├─► Planning Agent    (Step decomposition)
     ├─► Coding Agent      (Code generation / review)
     ├─► Data Analysis Agent (Statistics + insights)
     ├─► Content Agent     (Report / document generation)
     └─► QA Agent          (Quality scoring + verification)
              │
              ▼
        Final Result  ──► PostgreSQL  ──► WebSocket  ──► Dashboard
```

**Orchestration:** LangGraph builds a stateful directed graph. Each agent is a node. Conditional edges route execution based on the manager's plan and each agent's output.

---

## 3. Technology Stack

| Layer       | Technologies |
|-------------|--------------|
| Frontend    | Next.js 14, React 18, TypeScript, Tailwind CSS, Framer Motion, Recharts, Zustand, TanStack Query |
| Backend     | Python 3.11, FastAPI, SQLAlchemy (async), Alembic, WebSockets |
| AI / LLM    | LangGraph, OpenRouter API (GPT-4o / GPT-4o-mini), LangChain, sentence-transformers |
| RAG         | pgvector, cosine similarity search, pypdf, python-docx |
| Database    | PostgreSQL 16 + pgvector, Redis |
| Auth        | JWT (python-jose), bcrypt (passlib) |
| Testing     | pytest-asyncio, httpx, unittest.mock |
| Infra       | Docker, docker-compose |

---

## 4. AI Agents

| Agent | Role | Model | Temperature |
|-------|------|-------|-------------|
| Manager | Analyses requests, creates execution plan | GPT-4o | 0.3 |
| Research | Web search (Tavily) + synthesis | GPT-4o | 0.2 |
| Planning | Decomposes goals into ordered steps | GPT-4o | 0.2 |
| Coding | Generates, reviews, and debugs code | GPT-4o | 0.15 |
| Data Analysis | Statistical analysis + insights | GPT-4o | 0.1 |
| Content | Reports, documentation, articles | GPT-4o | 0.6 |
| QA | Quality scoring + error detection | GPT-4o | 0.1 |

Each agent:
- Inherits from `BaseAgent` with shared LLM client and token tracking
- Maintains a shared `AgentContext` passed between all agents in a workflow
- Returns a structured `AgentResult` with output, token count, latency, and metadata

---

## 5. Key Features

- **Multi-agent collaboration** via LangGraph stateful graph
- **Autonomous task planning** — Manager Agent creates dynamic execution plans
- **Long-term memory** — MemoryEntry table stores semantic/episodic agent memories
- **RAG (Retrieval-Augmented Generation)** — Upload PDF/DOCX/TXT, chunk, embed, query
- **Web research** — Tavily API integration with citation tracking
- **Human-in-the-loop** — Tasks requiring sensitive actions pause for user approval
- **Real-time updates** — WebSocket channel per task for live progress
- **Agent performance monitoring** — Per-agent metrics: success rate, tokens, cost, latency
- **Execution logs** — Every agent action logged to `execution_logs` table
- **JWT authentication** — Access + refresh token rotation
- **Role-based access** — Admin, Developer, Viewer roles
- **Input validation** — Pydantic v2 schemas with field validators
- **Rate limiting** — Configurable via middleware
- **Prompt injection protection** — Structured system prompts, no raw user input in system role

---

## 6. Project Structure

```
AgentX/
├── backend/
│   ├── app/
│   │   ├── agents/              # 7 specialized agents + base + LLM client
│   │   ├── api/routes/          # FastAPI routers (auth, tasks, agents, docs, analytics, ws)
│   │   ├── core/                # Config, security, logging
│   │   ├── db/
│   │   │   ├── base.py          # Async engine + session
│   │   │   ├── models/          # SQLAlchemy models (user, task, memory, agent)
│   │   │   └── migrations/      # Alembic env
│   │   ├── services/            # Business logic (task_service, auth_service)
│   │   ├── workflows/           # LangGraph graph definition
│   │   └── main.py              # FastAPI app entry point
│   ├── tests/                   # pytest unit + integration tests
│   ├── requirements.txt
│   ├── alembic.ini
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/          # Login + Register pages
│   │   │   └── (dashboard)/     # All dashboard pages
│   │   ├── components/          # Shared UI components
│   │   ├── lib/api.ts            # Axios client + typed API helpers
│   │   ├── store/               # Zustand state (auth)
│   │   └── types/               # TypeScript types
│   ├── package.json
│   ├── tailwind.config.ts
│   └── next.config.ts
└── docker/
    ├── docker-compose.yml
    ├── Dockerfile.backend
    └── Dockerfile.frontend
```

---

## 7. Quick Start

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 16 (with pgvector extension)
- Redis 7+
- Docker (optional)

### Option A: Docker (recommended)

```bash
cd docker

# 1. Create backend .env from example
cp ../backend/.env.example ../backend/.env
# Edit ../backend/.env with your API keys

# 2. Start everything
docker-compose up --build

# 3. Run migrations
docker exec agentx_backend alembic upgrade head

# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Option B: Manual Setup

```bash
# ── Backend ──────────────────────────────────────────────────────────────────
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Linux/Mac

pip install -r requirements.txt

cp .env.example .env
# Edit .env — add OPENROUTER_API_KEY and TAVILY_API_KEY

# Apply database migrations
alembic upgrade head

# Start the API server
uvicorn app.main:app --reload --port 8000

# ── Frontend ──────────────────────────────────────────────────────────────────
cd frontend
npm install
npm run dev        # http://localhost:3000
```

---

## 8. Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENROUTER_API_KEY` | OpenRouter API key (get at openrouter.ai) | ✅ |
| `TAVILY_API_KEY` | Tavily web search key (get at tavily.com) | Recommended |
| `DATABASE_URL` | Async PostgreSQL connection string | ✅ |
| `JWT_SECRET_KEY` | Random secret for JWT signing (min 32 chars) | ✅ |
| `APP_SECRET_KEY` | Random application secret | ✅ |
| `REDIS_URL` | Redis connection string | ✅ |
| `DEFAULT_MODEL` | LLM model (default: `openai/gpt-4o`) | Optional |
| `FAST_MODEL` | Faster/cheaper model (default: `openai/gpt-4o-mini`) | Optional |

---

## 9. Database Setup

### Create the database

```sql
CREATE USER agentx WITH PASSWORD 'agentx_pass';
CREATE DATABASE agentx_db OWNER agentx;
\c agentx_db
CREATE EXTENSION IF NOT EXISTS vector;  -- pgvector
```

### Run migrations

```bash
cd backend
alembic upgrade head
```

### Generate a new migration after model changes

```bash
alembic revision --autogenerate -m "describe your change"
alembic upgrade head
```

---

## 10. Running the Application

### Backend (development)

```bash
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API available at: `http://localhost:8000`  
Interactive docs: `http://localhost:8000/docs`

### Frontend (development)

```bash
cd frontend
npm run dev
```

Dashboard at: `http://localhost:3000`

### First-time setup

1. Navigate to `http://localhost:3000/register`
2. Create your account
3. Add your OpenRouter API key to `backend/.env`
4. Submit a task from the dashboard — agents will execute autonomously

---

## 11. Running Tests

```bash
cd backend

# Install test dependencies (included in requirements.txt)
pip install pytest pytest-asyncio httpx aiosqlite

# Run all tests
pytest

# Run with verbose output
pytest -v

# Run only agent tests
pytest tests/test_agents.py -v

# Run only API tests
pytest tests/test_api.py -v

# Run with coverage
pytest --cov=app --cov-report=term-missing
```

Tests use:
- Mocked LLM responses (no real API calls)
- In-memory SQLite database (no PostgreSQL required)
- AsyncMock for all async operations

---

## 12. API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login, get tokens |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| GET | `/api/v1/auth/me` | Current user profile |
| POST | `/api/v1/tasks/` | Create + run task |
| GET | `/api/v1/tasks/` | List tasks (paginated) |
| GET | `/api/v1/tasks/{id}` | Get task detail |
| POST | `/api/v1/tasks/{id}/approve` | Approve task (human-in-the-loop) |
| POST | `/api/v1/tasks/{id}/cancel` | Cancel task |
| GET | `/api/v1/tasks/{id}/logs` | Get execution logs |
| GET | `/api/v1/agents/` | List agent configs |
| PATCH | `/api/v1/agents/{type}` | Update agent config (admin) |
| GET | `/api/v1/agents/metrics/summary` | Agent performance metrics |
| POST | `/api/v1/documents/upload` | Upload document for RAG |
| GET | `/api/v1/documents/` | List documents |
| POST | `/api/v1/documents/query` | RAG query against documents |
| DELETE | `/api/v1/documents/{id}` | Delete document |
| GET | `/api/v1/analytics/dashboard` | Dashboard statistics |
| GET | `/api/v1/analytics/trends` | Task completion trends |
| GET | `/api/v1/analytics/agent-usage` | Agent usage breakdown |
| WS | `/ws/tasks/{task_id}` | Real-time task updates |

Full interactive documentation at `/docs` (Swagger UI) when `DEBUG=true`.

---

## 13. Dashboard Pages

| Page | URL | Description |
|------|-----|-------------|
| Overview | `/dashboard` | Stats, charts, recent tasks |
| Agents | `/dashboard/agents` | Agent fleet + performance |
| Tasks | `/dashboard/tasks` | All tasks with filters |
| Task Detail | `/dashboard/tasks/{id}` | Result, steps, logs tabs |
| Workflows | `/dashboard/workflows` | Architecture + pipeline visualization |
| Research | `/dashboard/research` | Research workspace |
| Documents | `/dashboard/documents` | Upload + RAG query |
| Memory | `/dashboard/memory` | Long-term memory entries |
| Logs | `/dashboard/logs` | Execution log viewer |
| Analytics | `/dashboard/analytics` | Charts + agent metrics table |
| Settings | `/dashboard/settings` | Profile, API keys, models |

---

## 14. FYP Documentation Notes

This project covers all standard FYP documentation requirements:

- **Problem Statement:** Existing AI tools are siloed. AgentX demonstrates collaborative, autonomous multi-agent workflows.
- **Methodology:** Agent-based architecture with LangGraph orchestration, RAG for knowledge retrieval, and human-in-the-loop controls.
- **System Architecture:** Modular layered design — API → Service → Agent → LLM → DB.
- **Database Design:** Four core tables (users, tasks, documents, memory) with relational foreign keys.
- **Security:** JWT auth, bcrypt passwords, input validation, role-based access, prompt injection mitigation.
- **Testing:** Unit tests for all 7 agents (mocked LLM) + integration tests for all API endpoints.
- **Evaluation Metrics:** Task completion rate, token consumption, QA quality score, execution time — all stored in DB and queryable.

For the complete FYP report (problem statement, literature review, diagrams, evaluation), see the `docs/` directory.

---

## License

MIT — built as a university Final Year Project.

---

*Built with LangGraph · OpenRouter · FastAPI · Next.js · PostgreSQL*
