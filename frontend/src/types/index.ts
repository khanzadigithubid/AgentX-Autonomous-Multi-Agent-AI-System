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

// ─── Observability types ───────────────────────────────────────────────────────

export interface AgentExecution {
  id: string;
  task_id: string;
  agent_type: string;
  execution_order: number;
  input_summary?: string;
  output_summary?: string;
  full_output?: string;
  status: "running" | "completed" | "failed" | "skipped";
  started_at: string;
  completed_at?: string;
  duration_ms: number;
  tokens_used: number;
  model_used?: string;
  tools_used: string[];
  error_message?: string;
  warnings: string[];
  exec_metadata: Record<string, unknown>;
}

export interface AgentHandoff {
  id: string;
  task_id: string;
  from_agent: string;
  to_agent: string;
  from_execution_id?: string;
  to_execution_id?: string;
  handoff_type: string;
  instructions?: string;
  handoff_at: string;
}

export interface DecisionLog {
  id: string;
  task_id: string;
  agent_execution_id?: string;
  agent_type: string;
  decision_type: string;
  description: string;
  reasoning?: string;
  previous_version_id?: string;
  new_version_id?: string;
  decision_metadata: Record<string, unknown>;
  created_at: string;
}

export interface OutputVersion {
  id: string;
  task_id: string;
  agent_execution_id?: string;
  agent_type: string;
  version_number: number;
  content: string;
  content_hash?: string;
  change_summary?: string;
  change_reason?: string;
  is_final: boolean;
  previous_version_id?: string;
  created_at: string;
}

export interface QAIssue {
  id: string;
  qa_review_id: string;
  task_id: string;
  severity: "critical" | "major" | "minor" | "info";
  category: string;
  description: string;
  suggestion?: string;
  affected_agent?: string;
  resolved: boolean;
  resolution_note?: string;
  created_at: string;
}

export interface QAReview {
  id: string;
  task_id: string;
  qa_execution_id?: string;
  target_execution_id?: string;
  verdict: "PASS" | "PASS_WITH_WARNINGS" | "FAIL";
  quality_score: number;
  completeness_score: number;
  accuracy_score: number;
  summary?: string;
  strengths: string[];
  approved: boolean;
  correction_requested: boolean;
  correction_target_agent?: string;
  correction_instructions?: string;
  correction_applied: boolean;
  review_round: number;
  created_at: string;
  issues: QAIssue[];
}

export interface WorkflowTrace {
  id: string;
  task_id: string;
  agent_sequence: Array<{
    agent: string;
    execution_id: string;
    status: string;
    duration_ms: number;
    tokens: number;
    timestamp: string;
  }>;
  total_agents: number;
  successful_agents: number;
  failed_agents: number;
  workflow_status: string;
  total_duration_ms: number;
  total_tokens: number;
  qa_verdict?: string;
  qa_score?: number;
  qa_issues_count: number;
  qa_corrections_count: number;
  started_at: string;
  completed_at?: string;
  trace_metadata: Record<string, unknown>;
}

export interface ObservabilitySummary {
  total_executions: number;
  successful_executions: number;
  failed_executions: number;
  avg_duration_ms: number;
  total_qa_reviews: number;
  qa_pass_rate: number;
  total_issues: number;
  critical_issues: number;
  total_decisions: number;
  total_versions: number;
}
