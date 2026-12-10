// ─── Task types ──────────────────────────────────────────────────────────────

export type TaskStatus =
  | "pending"
  | "planning"
  | "running"
  | "awaiting_approval"
  | "completed"
  | "failed"
  | "cancelled";

export type TaskPriority = "low" | "medium" | "high" | "critical";

export interface TaskStep {
  id: string;
  order: number;
  name: string;
  agent_type: string;
  status: string;
  output_data?: { output?: string };
  tokens_used: number;
  execution_time_ms?: number;
  started_at?: string;
  completed_at?: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_agents: string[];
  final_result?: string;
  error_message?: string;
  tokens_used: number;
  execution_time_ms?: number;
  cost_usd: number;
  requires_approval: boolean;
  approved_at?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  steps: TaskStep[];
}

export interface TaskListResponse {
  items: Task[];
  total: number;
  limit: number;
  offset: number;
}

// ─── Agent types ──────────────────────────────────────────────────────────────

export interface Agent {
  agent_type: string;
  display_name: string;
  description?: string;
  model: string;
  temperature: number;
  max_tokens: number;
  is_active: boolean;
  avatar_color: string;
  enabled_tools: string[];
}

export interface AgentMetrics {
  agent_type: string;
  tasks_handled: number;
  tasks_succeeded: number;
  tasks_failed: number;
  total_tokens: number;
  total_cost_usd: number;
  avg_execution_ms: number;
  avg_quality_score: number;
  success_rate: number;
}

// ─── Document types ───────────────────────────────────────────────────────────

export interface Document {
  id: string;
  filename: string;
  original_name: string;
  file_type: string;
  file_size: number;
  status: "processing" | "ready" | "failed";
  chunk_count: number;
  page_count?: number;
  summary?: string;
  created_at: string;
}

// ─── Analytics types ──────────────────────────────────────────────────────────

export interface DashboardStats {
  total_tasks: number;
  completed_tasks: number;
  failed_tasks: number;
  running_tasks: number;
  total_tokens_used: number;
  total_cost_usd: number;
  avg_execution_time_ms: number;
  documents_uploaded: number;
  success_rate: number;
  tasks_today: number;
}

export interface TaskTrend {
  date: string;
  completed: number;
  failed: number;
  tokens: number;
}

// ─── Log types ────────────────────────────────────────────────────────────────

export interface ExecutionLog {
  id: string;
  agent_type?: string;
  level: string;
  message: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}
