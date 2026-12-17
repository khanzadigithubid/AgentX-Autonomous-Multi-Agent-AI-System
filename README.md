<div align="center">

<img src="https://img.shields.io/badge/⚡-AgentX-7c3aed?style=for-the-badge&labelColor=0f0a2e" height="40"/>

# AgentX — Autonomous Multi-Agent AI System

<p>
  <img src="https://img.shields.io/badge/Next.js-14.2-black?style=flat-square&logo=next.js" />
  <img src="https://img.shields.io/badge/FastAPI-0.111-009688?style=flat-square&logo=fastapi" />
  <img src="https://img.shields.io/badge/LangGraph-0.1.19-7c3aed?style=flat-square&logo=langchain" />
  <img src="https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square&logo=typescript" />
  <img src="https://img.shields.io/badge/OpenRouter-GPT--4o--mini-ff6b35?style=flat-square&logo=openai" />
  <img src="https://img.shields.io/badge/Tailwind-3.4-38bdf8?style=flat-square&logo=tailwindcss" />
</p>

<p>
  <img src="https://img.shields.io/badge/License-MIT-22c55e?style=flat-square" />
  <img src="https://img.shields.io/badge/Status-Production%20Ready-22c55e?style=flat-square" />
  <img src="https://img.shields.io/badge/Deploy-Vercel%20%2B%20Render-7c3aed?style=flat-square" />
  <img src="https://img.shields.io/github/stars/khanzadigithubid/AgentX-Autonomous-Multi-Agent-AI-System?style=flat-square&color=f59e0b" />
</p>

<br/>

> **AgentX** is a production-grade autonomous AI platform where **7 specialized agents** collaborate using **LangGraph** to execute complex tasks — from web research and code generation to document intelligence and data analysis.

<br/>

**[🌐 Live Demo](https://kw-agentx-ai.vercel.app)** &nbsp;·&nbsp; **[📖 API Docs](https://agentx-autonomous-multi-agent-ai-system.onrender.com/docs)** &nbsp;·&nbsp; **[🐛 Report Bug](https://github.com/khanzadigithubid/AgentX-Autonomous-Multi-Agent-AI-System/issues)** &nbsp;·&nbsp; **[⭐ Star this repo](https://github.com/khanzadigithubid/AgentX-Autonomous-Multi-Agent-AI-System)**

</div>

---

## 📋 Table of Contents

- [✨ Features](#-features)
- [🤖 AI Agents](#-ai-agents)
- [🏗️ Architecture](#️-architecture)
- [🛠️ Tech Stack](#️-tech-stack)
- [🚀 Quick Start](#-quick-start)
- [🌐 Deployment](#-deployment)
- [📡 API Reference](#-api-reference)
- [📁 Project Structure](#-project-structure)
- [🔧 Environment Variables](#-environment-variables)
- [📄 License](#-license)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🤖 **7 AI Agents** | Specialized agents for every task type |
| ⚡ **LangGraph Workflows** | Stateful multi-agent orchestration |
| 📄 **RAG System** | Upload & query PDF, DOCX, TXT, MD, CSV |
| 🔍 **Web Research** | Real-time internet search via Tavily |
| 🧠 **Memory System** | Semantic & episodic long-term memory |
| 📊 **Analytics Dashboard** | Real-time metrics & performance charts |
| 🔐 **JWT Auth** | Secure login, register, token refresh |
| 🌙 **Dark / Light Theme** | Full theme support with smooth transitions |
| 📱 **Responsive Design** | Mobile, tablet & desktop ready |
| 🔔 **Notifications** | Real-time activity notifications |
| 🔎 **Smart Search** | Search across tasks and agents |
| 📈 **Live Updates** | Auto-refreshing data with WebSocket |

---

## 🤖 AI Agents

<table>
  <thead>
    <tr>
      <th>Icon</th>
      <th>Agent</th>
      <th>Role</th>
      <th>Specialization</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>🎯</td>
      <td><b>Manager Agent</b></td>
      <td>Orchestrator</td>
      <td>Plans execution, routes tasks to right agents</td>
    </tr>
    <tr>
      <td>🔍</td>
      <td><b>Research Agent</b></td>
      <td>Researcher</td>
      <td>Web search, information gathering, citations</td>
    </tr>
    <tr>
      <td>📋</td>
      <td><b>Planning Agent</b></td>
      <td>Strategist</td>
      <td>Task decomposition, step-by-step execution plans</td>
    </tr>
    <tr>
      <td>💻</td>
      <td><b>Coding Agent</b></td>
      <td>Developer</td>
      <td>Code generation, debugging, documentation</td>
    </tr>
    <tr>
      <td>📊</td>
      <td><b>Data Analysis Agent</b></td>
      <td>Analyst</td>
      <td>Statistical analysis, pattern recognition, insights</td>
    </tr>
    <tr>
      <td>✍️</td>
      <td><b>Content Agent</b></td>
      <td>Writer</td>
      <td>Writing, summarization, content creation</td>
    </tr>
    <tr>
      <td>✅</td>
      <td><b>QA Agent</b></td>
      <td>Verifier</td>
      <td>Quality scoring, accuracy verification, review</td>
    </tr>
  </tbody>
</table>

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         AgentX Platform                             │
│                                                                      │
│   ┌─────────────────────────────────────────────────────────────┐   │
│   │                    Next.js Frontend                          │   │
│   │  Dashboard │ Tasks │ Research │ Documents │ Analytics        │   │
│   └───────────────────────────┬─────────────────────────────────┘   │
│                                │ REST API + WebSocket                │
│   ┌───────────────────────────▼─────────────────────────────────┐   │
│   │                    FastAPI Backend                           │   │
│   │  Auth │ Tasks │ Documents │ Memory │ Analytics │ Agents      │   │
│   └───────────────────────────┬─────────────────────────────────┘   │
│                                │                                     │
│   ┌───────────────────────────▼─────────────────────────────────┐   │
│   │                  LangGraph Orchestration                     │   │
│   │                                                              │   │
│   │   User Request → 🎯 Manager → Routes to Agents              │   │
│   │                                                              │   │
│   │   🔍 Research ──┐                                           │   │
│   │   📋 Planning ──┤                                           │   │
│   │   💻 Coding  ──┼──→ 🎯 Manager → ✅ QA → Final Result      │   │
│   │   📊 Data    ──┤                                           │   │
│   │   ✍️  Content ──┘                                           │   │
│   └─────────────────────────────────────────────────────────────┘   │
│                                                                      │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│   │   SQLite DB  │  │  OpenRouter  │  │      Tavily Search        │  │
│   │  (PostgreSQL │  │  GPT-4o-mini │  │   Real-time Web Data      │  │
│   │  production) │  │   AI Models  │  │                          │  │
│   └──────────────┘  └──────────────┘  └──────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

### 🎨 Frontend
| Technology | Version | Purpose |
|-----------|---------|---------|
| ![Next.js](https://img.shields.io/badge/Next.js-black?logo=next.js&logoColor=white&style=flat-square) | 14.2 | React framework with App Router |
| ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white&style=flat-square) | 5.5 | Type safety |
| ![Tailwind](https://img.shields.io/badge/Tailwind-38bdf8?logo=tailwindcss&logoColor=white&style=flat-square) | 3.4 | Utility-first styling |
| ![Framer](https://img.shields.io/badge/Framer_Motion-black?logo=framer&logoColor=white&style=flat-square) | 11.2 | Animations & transitions |
| ![React Icons](https://img.shields.io/badge/React_Icons-e91e63?logo=react&logoColor=white&style=flat-square) | 5.x | Icon library (Remix Icons) |
| ![TanStack](https://img.shields.io/badge/TanStack_Query-ff4154?logo=reactquery&logoColor=white&style=flat-square) | 5.45 | Server state management |
| ![Zustand](https://img.shields.io/badge/Zustand-brown?logo=react&logoColor=white&style=flat-square) | 4.5 | Client state management |
| ![Recharts](https://img.shields.io/badge/Recharts-22b5bf?logo=react&logoColor=white&style=flat-square) | 2.12 | Data visualization charts |

### ⚙️ Backend
| Technology | Version | Purpose |
|-----------|---------|---------|
| ![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white&style=flat-square) | 0.111 | High-performance Python API |
| ![LangGraph](https://img.shields.io/badge/LangGraph-7c3aed?logo=langchain&logoColor=white&style=flat-square) | 0.1.19 | Multi-agent orchestration |
| ![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?logo=langchain&logoColor=white&style=flat-square) | 0.2.6 | LLM framework |
| ![OpenRouter](https://img.shields.io/badge/OpenRouter-ff6b35?logo=openai&logoColor=white&style=flat-square) | — | AI model routing |
| ![Tavily](https://img.shields.io/badge/Tavily-blue?logo=google&logoColor=white&style=flat-square) | 0.3.3 | Web search API |
| ![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-red?logo=python&logoColor=white&style=flat-square) | 2.0.30 | Async ORM |
| ![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white&style=flat-square) | — | Local database |
| ![JWT](https://img.shields.io/badge/JWT-000000?logo=jsonwebtokens&logoColor=white&style=flat-square) | — | Authentication |

---

## 🚀 Quick Start

### 📋 Prerequisites

```bash
# Required
Python 3.11+
Node.js 18+

# API Keys needed
OpenRouter API key  →  https://openrouter.ai  (free tier available)
Tavily API key      →  https://tavily.com     (free tier available)
```

### 1️⃣ Clone Repository

```bash
git clone https://github.com/khanzadigithubid/AgentX-Autonomous-Multi-Agent-AI-System.git
cd "AgentX-Autonomous-Multi-Agent-AI-System"
```

### 2️⃣ Backend Setup

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Setup environment
cp .env.example .env

# Edit .env — add your API keys:
# OPENROUTER_API_KEY=sk-or-v1-...
# TAVILY_API_KEY=tvly-...

# Run backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3️⃣ Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Setup environment
echo "NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1" > .env.local

# Run frontend
npm run dev
```

### 4️⃣ Open in Browser

| Service | URL |
|---------|-----|
| 🌐 Frontend | http://localhost:3000 |
| ⚙️ Backend API | http://localhost:8000 |
| 📖 Swagger Docs | http://localhost:8000/docs |

---

## 🌐 Deployment

### 🔴 Live Deployment

| Service | Platform | URL |
|---------|----------|-----|
| 🌐 Frontend | Vercel | https://kw-agentx-ai.vercel.app |
| ⚙️ Backend | Render | https://agentx-autonomous-multi-agent-ai-system.onrender.com |
| 📖 API Docs | Render | https://agentx-autonomous-multi-agent-ai-system.onrender.com/docs |

### 🚀 Deploy Your Own

**Backend → [Render.com](https://render.com)** (Free)

```yaml
Root Directory: backend
Build Command:  pip install -r requirements.txt
Start Command:  uvicorn app.main:app --host 0.0.0.0 --port $PORT
Runtime:        Python 3.11
```

Required environment variables:
```env
OPENROUTER_API_KEY=sk-or-v1-...
TAVILY_API_KEY=tvly-...
DATABASE_URL=sqlite+aiosqlite:///./agentx.db
JWT_SECRET_KEY=your-secret-key-here
APP_SECRET_KEY=your-app-secret-here
```

**Frontend → [Vercel.com](https://vercel.com)** (Free)

```yaml
Root Directory: frontend
Framework:      Next.js
```

Required environment variable:
```env
NEXT_PUBLIC_API_URL=https://your-render-service.onrender.com/api/v1
```

---

## 📡 API Reference

### 🔐 Authentication
```http
POST   /api/v1/auth/register          # Create new account
POST   /api/v1/auth/login             # Login & get tokens
GET    /api/v1/auth/me                # Get current user
POST   /api/v1/auth/refresh           # Refresh access token
PATCH  /api/v1/auth/me                # Update profile
POST   /api/v1/auth/change-password   # Change password
```

### ⚡ Tasks
```http
POST   /api/v1/tasks/                 # Create & execute task
GET    /api/v1/tasks/                 # List all tasks
GET    /api/v1/tasks/{id}             # Get task details
POST   /api/v1/tasks/{id}/approve     # Approve pending task
POST   /api/v1/tasks/{id}/cancel      # Cancel running task
GET    /api/v1/tasks/{id}/logs        # Get execution logs
```

### 📄 Documents (RAG)
```http
POST   /api/v1/documents/upload       # Upload document
GET    /api/v1/documents/             # List documents
POST   /api/v1/documents/query        # AI query over documents
DELETE /api/v1/documents/{id}         # Delete document
```

### 🤖 Agents
```http
GET    /api/v1/agents/                # List all agents
GET    /api/v1/agents/{type}          # Get agent details
PATCH  /api/v1/agents/{type}          # Update agent config
GET    /api/v1/agents/metrics/summary # Agent performance metrics
```

### 📊 Analytics
```http
GET    /api/v1/analytics/dashboard    # Dashboard stats
GET    /api/v1/analytics/trends       # Task trends (n days)
GET    /api/v1/analytics/agent-usage  # Agent usage distribution
```

### 🧠 Memory
```http
GET    /api/v1/memory/                # List memories
POST   /api/v1/memory/                # Create memory entry
DELETE /api/v1/memory/{id}            # Delete memory
DELETE /api/v1/memory/                # Clear all memories
```

---

## 📁 Project Structure

```
AgentX/
├── 📂 backend/
│   ├── 📂 app/
│   │   ├── 📂 agents/              # 7 AI agents
│   │   │   ├── 🎯 manager_agent.py
│   │   │   ├── 🔍 research_agent.py
│   │   │   ├── 📋 planning_agent.py
│   │   │   ├── 💻 coding_agent.py
│   │   │   ├── 📊 data_analysis_agent.py
│   │   │   ├── ✍️  content_agent.py
│   │   │   ├── ✅ qa_agent.py
│   │   │   ├── base.py             # Base agent class
│   │   │   └── llm_client.py       # OpenRouter wrapper
│   │   ├── 📂 api/
│   │   │   ├── deps.py             # Auth dependencies
│   │   │   └── 📂 routes/          # API endpoints
│   │   │       ├── auth.py
│   │   │       ├── tasks.py
│   │   │       ├── agents.py
│   │   │       ├── documents.py
│   │   │       ├── analytics.py
│   │   │       ├── memory.py
│   │   │       └── websocket.py
│   │   ├── 📂 core/
│   │   │   ├── config.py           # Settings & env vars
│   │   │   ├── security.py         # JWT & bcrypt
│   │   │   └── logging.py          # Structured logging
│   │   ├── 📂 db/
│   │   │   ├── base.py             # DB connection
│   │   │   └── 📂 models/          # SQLAlchemy models
│   │   ├── 📂 services/            # Business logic
│   │   ├── 📂 workflows/
│   │   │   └── graph.py            # LangGraph workflow
│   │   └── main.py                 # FastAPI entry point
│   ├── requirements.txt
│   └── runtime.txt                 # Python 3.11.9
│
├── 📂 frontend/
│   ├── 📂 src/
│   │   ├── 📂 app/
│   │   │   ├── 📂 (auth)/          # Login, Register pages
│   │   │   └── 📂 dashboard/       # All dashboard pages
│   │   │       ├── page.tsx        # Overview
│   │   │       ├── agents/         # AI Agents
│   │   │       ├── tasks/          # Task management
│   │   │       ├── research/       # Web research
│   │   │       ├── documents/      # RAG documents
│   │   │       ├── memory/         # Agent memory
│   │   │       ├── logs/           # Execution logs
│   │   │       ├── analytics/      # Performance charts
│   │   │       ├── workflows/      # Pipeline visualization
│   │   │       └── settings/       # User settings
│   │   ├── 📂 components/
│   │   │   ├── layout/             # Sidebar, TopBar
│   │   │   ├── tasks/              # Task components
│   │   │   ├── agents/             # Agent cards
│   │   │   └── charts/             # Chart components
│   │   ├── 📂 lib/
│   │   │   └── api.ts              # Axios API client
│   │   ├── 📂 store/
│   │   │   └── authStore.ts        # Zustand auth store
│   │   └── 📂 types/
│   │       └── index.ts            # TypeScript types
│   ├── next.config.js
│   ├── tailwind.config.ts
│   └── vercel.json
│
├── 📂 docker/                      # Docker configuration
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   └── docker-compose.yml
│
└── 📄 README.md
```

---

## 🔧 Environment Variables

### Backend `backend/.env`

```env
# ── Application ─────────────────────────────────────────
APP_NAME=AgentX
APP_ENV=production
DEBUG=false

# ── Database ────────────────────────────────────────────
DATABASE_URL=sqlite+aiosqlite:///./agentx.db

# ── AI Keys ─────────────────────────────────────────────
OPENROUTER_API_KEY=sk-or-v1-...        # https://openrouter.ai
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
DEFAULT_MODEL=openai/gpt-4o-mini
TAVILY_API_KEY=tvly-...                # https://tavily.com

# ── Security ────────────────────────────────────────────
JWT_SECRET_KEY=your-jwt-secret-min-32-chars
APP_SECRET_KEY=your-app-secret-min-32-chars
ACCESS_TOKEN_EXPIRE_MINUTES=60

# ── CORS ────────────────────────────────────────────────
ALLOWED_ORIGINS=["https://your-app.vercel.app","http://localhost:3000"]

# ── Storage ─────────────────────────────────────────────
UPLOAD_DIR=./uploads
MAX_FILE_SIZE_MB=50
```

### Frontend `frontend/.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

---

## 🖥️ Pages Overview

| Page | Route | Description |
|------|-------|-------------|
| 🏠 Dashboard | `/dashboard` | Stats, charts, recent tasks |
| 🤖 Agents | `/dashboard/agents` | 7 AI agents with metrics |
| ✅ Tasks | `/dashboard/tasks` | Create & manage tasks |
| 🔍 Research | `/dashboard/research` | AI web research workspace |
| 📄 Documents | `/dashboard/documents` | Upload & RAG query |
| 🔀 Workflows | `/dashboard/workflows` | Pipeline visualization |
| 🧠 Memory | `/dashboard/memory` | Agent memory store |
| 📋 Logs | `/dashboard/logs` | Real-time execution logs |
| 📊 Analytics | `/dashboard/analytics` | Performance metrics |
| ⚙️ Settings | `/dashboard/settings` | Profile & configuration |

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

### Built with ❤️ using

![LangGraph](https://img.shields.io/badge/LangGraph-7c3aed?style=for-the-badge&logo=langchain&logoColor=white)
![OpenRouter](https://img.shields.io/badge/OpenRouter-ff6b35?style=for-the-badge&logo=openai&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-black?style=for-the-badge&logo=next.js&logoColor=white)

<br/>

**[🌐 Live Demo](https://kw-agentx-ai.vercel.app)** &nbsp;·&nbsp; **[📖 API Docs](https://agentx-autonomous-multi-agent-ai-system.onrender.com/docs)** &nbsp;·&nbsp; **[⭐ Give a Star](https://github.com/khanzadigithubid/AgentX-Autonomous-Multi-Agent-AI-System)**

<br/>

*If you found this project useful, please consider giving it a ⭐ star on GitHub!*

</div>
