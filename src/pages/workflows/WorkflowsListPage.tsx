import React, { useEffect, useMemo, useRef, useState } from "react";
import { Button, Col, Empty, Input, Modal, Row, Space, Tag, Typography } from "antd";
import { PlusOutlined, SearchOutlined, SlidersOutlined, PlayCircleOutlined, CommentOutlined } from "@ant-design/icons";
import { PipelineItem } from "../../types/platform";
import WorkflowStepWizard from "./WorkflowStepWizard";

const { Text, Title } = Typography;

type WorkflowRunResult = {
  instanceId: string;
  status: string;
  workflowId: string;
  startedAt: string;
};

interface WorkflowsListPageProps {
  workflows: PipelineItem[];
  onLaunchWorkflow: (wf: PipelineItem, inputParams: string) => Promise<WorkflowRunResult | void> | WorkflowRunResult | void;
  onFillPrompt?: (wf: PipelineItem) => void;
  onOpenCreate?: () => void;
  onOpenEdit?: (wf: PipelineItem) => void;
  onDelete: (id: string) => void;
  onSaveWorkflow?: (wf: PipelineItem) => void | Promise<void>;
  hideHeader?: boolean;
}

export const WorkflowsListPage: React.FC<WorkflowsListPageProps> = ({
  workflows,
  onLaunchWorkflow,
  onOpenCreate,
  onOpenEdit,
  onDelete,
  onSaveWorkflow,
  hideHeader = false,
}) => {
  const [viewMode, setViewMode] = useState<"hub" | "studio">("hub");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [activeWorkflow, setActiveWorkflow] = useState<PipelineItem | null>(null);
  const [runningWorkflowId, setRunningWorkflowId] = useState<string | null>(null);
  const [runResults, setRunResults] = useState<Record<string, string>>({});
  const [runErrors, setRunErrors] = useState<Record<string, string>>({});
  const [runTarget, setRunTarget] = useState<PipelineItem | null>(null);
  const [runInputJson, setRunInputJson] = useState("{}");
  const [runInputError, setRunInputError] = useState<string | null>(null);

  const catContainerRef = useRef<HTMLDivElement | null>(null);
  const [catIndicator, setCatIndicator] = useState<{ left: number; width: number }>({ left: 3, width: 92 });
  const catItemRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(workflows.map((item) => item.category).filter(Boolean)));
    return [
      { label: "全部工作流", value: "ALL", count: workflows.length },
      ...unique.map((value) => ({
        label: value,
        value,
        count: workflows.filter((item) => item.category === value).length,
      })),
    ];
  }, [workflows]);

  useEffect(() => {
    const target = catItemRefs.current[selectedCategory];
    if (target && catContainerRef.current) {
      const containerRect = catContainerRef.current.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      setCatIndicator({ left: targetRect.left - containerRect.left, width: targetRect.width });
    }
  }, [selectedCategory, categories.length]);

  const filteredWorkflows = useMemo(() => workflows.filter((workflow) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [
      workflow.name,
      workflow.description,
      workflow.category,
      ...(workflow.tags || []),
    ].some((value) => String(value || "").toLowerCase().includes(query));
    const matchesCategory = selectedCategory === "ALL" || workflow.category === selectedCategory;
    return matchesSearch && matchesCategory;
  }), [workflows, search, selectedCategory]);

  const handleCreateNew = () => {
    if (onOpenCreate) {
      onOpenCreate();
      return;
    }
    setActiveWorkflow({
      id: "",
      name: "",
      description: "",
      category: "",
      badge: "",
      promptTemplate: "",
      tags: [],
      enabled: true,
      gitRepositories: [],
      mcpServers: [],
      skills: [],
    });
    setViewMode("studio");
  };

  const handleEdit = (workflow: PipelineItem) => {
    if (onOpenEdit) {
      onOpenEdit({ id: workflow.id, name: workflow.name, description: workflow.description } as PipelineItem);
      return;
    }
    setActiveWorkflow(workflow);
    setViewMode("studio");
  };

  const handleRun = (workflow: PipelineItem) => {
    if (runningWorkflowId || workflow.enabled === false || !(workflow.steps?.length)) return;
    setRunTarget(workflow);
    setRunInputJson("{}");
    setRunInputError(null);
  };

  const handleConfirmRun = async () => {
    if (!runTarget) return;
    let input: unknown;
    try {
      input = JSON.parse(runInputJson);
      if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new Error("输入必须是 JSON 对象");
      }
    } catch (error: any) {
      setRunInputError(error?.message || "JSON 输入无效");
      return;
    }

    const workflow = runTarget;
    setRunningWorkflowId(workflow.id);
    setRunErrors((previous) => ({ ...previous, [workflow.id]: "" }));
    setRunInputError(null);
    try {
      const result = await onLaunchWorkflow(workflow, JSON.stringify(input));
      if (result) {
        setRunResults((previous) => ({
          ...previous,
          [workflow.id]: result.status + " · " + result.instanceId,
        }));
      } else {
        setRunResults((previous) => ({ ...previous, [workflow.id]: "已提交，等待服务端状态" }));
      }
      setRunTarget(null);
    } catch (cause) {
      setRunErrors((previous) => ({
        ...previous,
        [workflow.id]: cause instanceof Error ? cause.message : "工作流启动失败",
      }));
    } finally {
      setRunningWorkflowId(null);
    }
  };

  if (viewMode === "studio" && activeWorkflow) {
    return (
      <WorkflowStepWizard
        workflow={activeWorkflow}
        onBack={() => setViewMode("hub")}
        onSave={async (saved) => {
          await onSaveWorkflow?.(saved);
          setActiveWorkflow(saved);
        }}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 px-6 py-7 lg:px-9">
      <div className="mx-auto max-w-7xl space-y-6">
        {!hideHeader && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <Text className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Workflow Studio</Text>
                <Title level={3} className="!mb-1 !mt-2">工作流</Title>
                <Text type="secondary">这里只显示已保存到服务端的工作流定义与真实运行状态。</Text>
              </div>
              <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateNew}>新建工作流</Button>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div ref={catContainerRef} className="relative flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
                {categories.map((category) => (
                  <button
                    key={category.value}
                    ref={(element) => { catItemRefs.current[category.value] = element; }}
                    onClick={() => setSelectedCategory(category.value)}
                    className={`relative z-10 rounded-lg px-3 py-2 text-xs transition ${selectedCategory === category.value ? "font-bold text-indigo-700" : "text-slate-500 hover:text-slate-800"}`}
                  >
                    {category.label} <span className="ml-1 opacity-60">({category.count})</span>
                  </button>
                ))}
                <div
                  className="pointer-events-none absolute bottom-1 top-1 rounded-lg bg-white shadow-sm transition-all"
                  style={{ left: catIndicator.left, width: catIndicator.width }}
                />
              </div>
              <Input
                prefix={<SearchOutlined className="text-slate-400" />}
                placeholder="搜索工作流名称、描述或标签"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                allowClear
                className="max-w-sm"
              />
            </div>
          </div>
        )}

        {filteredWorkflows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Empty description={workflows.length === 0 ? "数据库中还没有已保存的工作流" : "没有匹配的工作流"} />
            <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateNew} className="mt-4">
              创建第一个工作流
            </Button>
          </div>
        ) : (
          <Row gutter={[16, 16]}>
            {filteredWorkflows.map((workflow) => {
              const steps = workflow.steps || [];
              const canRun = workflow.enabled !== false && steps.length > 0;
              return (
                <Col xs={24} md={12} xl={8} key={workflow.id}>
                  <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Text className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          {workflow.category || "未分类"}
                        </Text>
                        <h3 className="mt-1 text-base font-bold text-slate-900">{workflow.name || "未命名工作流"}</h3>
                      </div>
                      <Tag color={workflow.enabled === false ? "default" : "success"}>
                        {workflow.enabled === false ? "已停用" : "已启用"}
                      </Tag>
                    </div>

                    <p className="mt-3 min-h-10 text-xs leading-6 text-slate-500">
                      {workflow.description || "暂无描述"}
                    </p>

                    <div className="mt-4 rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>执行节点</span>
                        <strong className="text-slate-800">{steps.length}</strong>
                      </div>
                      {steps.length > 0 ? (
                        <ol className="mt-2 space-y-2">
                          {steps.slice(0, 4).map((step, index) => (
                            <li key={step.id || index} className="flex items-center gap-2 text-xs text-slate-600">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">{index + 1}</span>
                              <span className="truncate">{step.name || step.type || "未命名节点"}</span>
                            </li>
                          ))}
                          {steps.length > 4 && <li className="pl-7 text-[11px] text-slate-400">另有 {steps.length - 4} 个节点</li>}
                        </ol>
                      ) : (
                        <p className="mt-2 text-xs text-amber-700">尚未配置可执行节点，暂不能运行。</p>
                      )}
                    </div>

                    {workflow.tags?.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {workflow.tags.map((tag) => (
                          <Tag key={tag}>{tag}</Tag>
                        ))}
                      </div>
                    )}

                    {(runResults[workflow.id] || runErrors[workflow.id]) && (
                      <div className={`mt-3 rounded-lg px-3 py-2 text-xs ${runErrors[workflow.id] ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                        {runErrors[workflow.id] || `最近一次提交：${runResults[workflow.id]}`}
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                      <Space size={6}>
                        <Button size="small" icon={<SlidersOutlined />} onClick={() => handleEdit(workflow)}>编辑配置</Button>
                        {workflow.promptTemplate?.trim() && onFillPrompt && (
                          <Button size="small" icon={<CommentOutlined />} onClick={() => onFillPrompt(workflow)}>在对话中使用</Button>
                        )}
                      </Space>
                      <Button
                        size="small"
                        type="primary"
                        icon={<PlayCircleOutlined />}
                        disabled={!canRun || runningWorkflowId !== null}
                        loading={runningWorkflowId === workflow.id}
                        onClick={() => void handleRun(workflow)}
                      >
                        运行工作流
                      </Button>
                    </div>
                    <div className="mt-2 text-[10px] text-slate-400">
                      版本：{workflow.version || "未记录"} · 更新：{workflow.updatedAt || "未记录"}
                    </div>
                  </article>
                </Col>
              );
            })}
          </Row>
        )}

        <Modal
          title={runTarget ? "运行工作流 · " + runTarget.name : "运行工作流"}
          open={Boolean(runTarget)}
          onCancel={() => setRunTarget(null)}
          onOk={() => void handleConfirmRun()}
          okText="开始运行"
          cancelText="取消"
          confirmLoading={runningWorkflowId !== null}
          destroyOnClose
        >
          <div className="space-y-3">
            <p className="text-xs leading-6 text-slate-500">
              输入对象会作为本次工作流的 inputParams 传给后端。只填写本次运行需要的数据，不要放入 API Key 或其他秘密。
            </p>
            <Input.TextArea
              value={runInputJson}
              onChange={(event) => {
                setRunInputJson(event.target.value);
                setRunInputError(null);
              }}
              rows={10}
              spellCheck={false}
              className="font-mono text-xs"
            />
            {runInputError && <div className="text-xs text-rose-600">{runInputError}</div>}
          </div>
        </Modal>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <div className="text-sm font-semibold text-slate-800">需要新的自动化流程？</div>
            <div className="mt-1 text-xs text-slate-500">从空白定义开始，保存后再运行；没有配置的节点不会被模拟执行。</div>
          </div>
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateNew}>新建工作流</Button>
          </Space>
        </div>
      </div>
    </div>
  );
};

export default WorkflowsListPage;
