// 平台全局通用类型定义

export type NavTab = "chat" | "agents" | "knowledge" | "tools" | "logs" | "settings" | "workflows";

export type StepActionType =
  | "INPUT_EXTRACT"   // 字段映射与数据提取
  | "RULE_CHECK"      // 规则计算与判断
  | "HTTP_TOOL"       // 外部 API / 接口调用
  | "HITL_APPROVAL"   // 人工安全审批与复核
  | "LLM_REDUCE";     // 大模型总结与结果输出

export interface PipelineStep {
  id: string;
  name: string;
  type: StepActionType;
  description?: string;
  config: {
    fields?: string;
    maskSensitive?: boolean;
    ruleExpr?: string;
    apiUrl?: string;
    apiMethod?: "GET" | "POST" | "PUT";
    apiHeaders?: string;
    apiBodyTemplate?: string;
    approverRole?: string;
    timeoutSeconds?: number;
    outputFormat?: "STREAM_TEXT" | "JSON" | "TABLE";
  };
}

export interface McpServerTool {
  name: string;
  description: string;
  enabled: boolean;
}

export interface McpServerConfig {
  id: string;
  name: string;
  description: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  transport?: "stdio" | "sse" | "http";
  enabled: boolean;
  tools?: McpServerTool[];
  status?: "connected" | "disconnected" | "standby";
  type?: "feishu" | "dingtalk" | "wechat" | "custom_mcp" | "git_pr" | "email";
  webhookUrl?: string;
  secretToken?: string;
  decisionMode?: "ai_adaptive" | "always_exec" | "p0_only";
  triggerCondition?: "p0_only" | "p0_p1" | "all";
}

export interface AgentSkillConfig {
  id: string;
  name: string;
  description: string;
  icon?: string;
  enabled: boolean;
  triggerRule?: string;
  promptInstruction: string;
  parametersSchema?: string;
  category?: string;
}

export interface ContextVariable {
  key: string;
  name: string;
  example: string;
  description: string;
}

export interface PromptSuggestionItem {
  id: string;
  label: string;
  prompt: string;
  category: string;
  enabled: boolean;
  icon?: string;
  executionMode?: "chat" | "pipeline" | "silent";
  toolPermission?: "readonly" | "sandbox" | "sudo";
  injectDiff?: boolean;
  contextRounds?: "single" | "recent3" | "all";
  preferredModel?: string;
  temperature?: number;
  enableThinking?: boolean;
  riskAction?: "warn" | "block_pr" | "webhook";
}

export interface AgentPromptConfig {
  systemPrompt: string;
  persona: string;
  greetingMessage?: string;
  scenarioId?: string;
  suggestions?: PromptSuggestionItem[];
  variables?: ContextVariable[];
  safetyRules?: string[];
  userPromptTemplate?: string;
}

export interface AgentModelConfig {
  model: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  modePreset: "developer" | "reviewer" | "release" | "custom";
}

export interface GitRepositoryConfig {
  id?: string;                      // 仓库唯一标识，如 repo-frontend
  name?: string;                    // 仓库业务名称，如 前端核心工程 (frontend-web)
  repoUrl: string;                  // Git 仓库远程地址
  branch: string;                   // 监控目标分支，如 main, dev, release/v2.1
  authType: "token" | "ssh" | "none"; // 认证方式
  accessToken?: string;             // 仅本次表单输入，不由服务端回传
  sshKey?: string;                  // 仅本次表单输入，不由服务端回传
  accessTokenConfigured?: boolean;
  sshKeyConfigured?: boolean;
  localPath?: string;               // 本地代码仓库物理路径
  pollingIntervalMinutes: number;   // 检查频率（分钟）
  autoAnalyzeCommit: boolean;       // 每次新提交自动代码体检
  enabled?: boolean;                // 是否开启监控
  watchEvents?: {
    push: boolean;                  // 监控 Push
    pullRequest: boolean;           // 监控 PR
    tagCreate: boolean;             // 监控 Tag
  };
  lastCommitSha?: string;           // 最近一次提交 SHA
  lastCommitMessage?: string;       // 最近一次提交说明
  lastCommitAuthor?: string;        // 最近一次提交人
  lastCommitTime?: string;          // 最近一次提交时间
  filesCount?: number;              // 改动文件数
  healthStatus?: "healthy" | "warning" | "error"; // 健康状态
  healthMessage?: string;           // 质检概况说明
  status: "connected" | "disconnected" | "connecting" | "error";
  errorMsg?: string;
}

export interface PipelineItem {
  id: string;
  name: string;
  description: string;
  category: string;
  badge: string;
  icon?: string;
  promptTemplate: string;
  tags: string[];
  version?: string;
  enabled: boolean;
  sortOrder?: number;
  updatedAt?: string;
  topologyJson?: string;
  steps?: PipelineStep[];
  agentId?: string;
  mcpServers?: McpServerConfig[];
  skills?: AgentSkillConfig[];
  promptConfig?: AgentPromptConfig;
  modelConfig?: AgentModelConfig;
  gitConfig?: GitRepositoryConfig;
  gitRepositories?: GitRepositoryConfig[];
}

export interface AgentItem {
  id: string;
  name: string;
  description: string;
  avatarColor: string;
  model: string;
  temperature: number;
  systemPrompt: string;
  toolsCount: number;
  selectedTools?: string[];
  kbCount: number;
  enableMemory: boolean;
  status: "PUBLISHED" | "DRAFT" | "OFFLINE" | "UNKNOWN";
  updatedAt?: string;
}

export interface KnowledgeDocument {
  id: string;
  name: string;
  size: string;
  chunks: number;
  status: "READY" | "INDEXING" | "FAILED";
  updatedAt: string;
  type: "pdf" | "md" | "txt" | "xlsx";
}

export interface ToolItem {
  id: string;
  name: string;
  displayName: string;
  desc: string;
  category: "SYSTEM" | "BUSINESS" | "EXTERNAL";
  isEnabled: boolean;
  paramsSchema: string;
}

export interface AuditLogItem {
  id: string;
  time: string;
  agentName: string;
  eventType: string;
  toolName?: string;
  parameters?: string;
  model: string;
  duration: string;
  tokensIn: number;
  tokensOut: number;
  isRealUsage?: boolean;
  status: "SUCCESS" | "FAILED" | "TIMEOUT" | "ABORTED";
}

// ══════════════ 工作流运行时与瀑布流类型 ══════════════

export interface WorkflowInstanceData {
  id: string;
  workflowId: string;
  status: "RUNNING" | "SUSPENDED_APPROVAL" | "COMPLETED" | "FAILED" | "REJECTED_ROLLED_BACK";
  triggeredBy: string;
  startedAt: string;
  finishedAt?: string;
  currentNodeId?: string;
  inputParams?: string;
}

export interface NodeExecutionData {
  id: string;
  instanceId: string;
  nodeId: string;
  nodeName: string;
  nodeType: string;
  status: "RUNNING" | "SUCCESS" | "FAILED" | "BLOCKED" | "COMPENSATED";
  outputPayload?: string;
  startedAt?: string;
  endedAt?: string;
  latencyMs?: number;
  costTokens?: number;
}

export interface ApprovalTicketData {
  id: string;
  instanceId: string;
  nodeId: string;
  policyLevel: string;
  riskScore: number;
  operationSummary: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  operatorId?: string;
  auditReason?: string;
  signatureHash?: string;
  decidedAt?: string;
}

export interface WorkflowEventMessageData {
  eventType: string;
  instanceId: string;
  nodeId?: string;
  nodeName?: string;
  nodeType?: string;
  status?: string;
  payload?: any;
  timestamp?: number;
}
