import React, { useState, useEffect, useRef } from "react";
import {
  Database,
  Upload,
  FileText,
  Search,
  CheckCircle2,
  Trash2,
  Sparkles,
  RefreshCw,
  FolderOpen,
  Plus,
  X,
  FileCode,
  Layers,
  ArrowRight,
  Download,
  Edit2,
  FileDown,
  BookOpen,
} from "lucide-react";
import {
  fetchKnowledgeChunksApi,
  uploadKnowledgeChunkApi,
  deleteKnowledgeChunkApi,
  updateKnowledgeChunkApi,
  searchKnowledgeApi,
  KnowledgeChunkItem,
  RagRecallItem,
} from "../../services/api";
import { useToast } from "@/context/ToastContext";

export default function KnowledgePage() {
  const toast = useToast();
  const [chunks, setChunks] = useState<KnowledgeChunkItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // 混合检索测试台状态 (默认为空，由用户真实输入)
  const [testQuery, setTestQuery] = useState("");
  const [recallResults, setRecallResults] = useState<RagRecallItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // 文件上传与手动录入状态
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualKeywords, setManualKeywords] = useState("");
  const [manualCategory, setManualCategory] = useState("ENTERPRISE");
  const [manualContent, setManualContent] = useState("");

  // 在线编辑切片弹窗状态
  const [editingChunk, setEditingChunk] = useState<KnowledgeChunkItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editKeywords, setEditKeywords] = useState("");
  const [editCategory, setEditCategory] = useState("ENTERPRISE");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // 加载知识库切片列表
  const loadChunks = async () => {
    setLoading(true);
    try {
      const data = await fetchKnowledgeChunksApi();
      setChunks(data);
      setLoadError(null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "知识库读取失败");
      toast.error("知识库读取失败，当前列表不是空知识库。");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChunks();
  }, []);

  // 真实文本文件上传
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const textExts = ["txt", "md", "markdown", "json", "csv", "sql", "log", "yaml", "yml", "xml", "html"];

    if (!textExts.includes(ext)) {
      toast.warning(
        `您选择的「${file.name}」属于二进制格式，请另存为 Markdown 或纯文本文件后再行导入，或点击「录入切片」直接粘贴。`,
        "文件格式提示"
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();

    reader.onload = async (event) => {
      const content = event.target?.result as string;
      if (!content || !content.trim()) {
        toast.warning("上传的文件内容为空，无法存入知识库", "空文件提示");
        setIsUploading(false);
        return;
      }

      try {
        const res = await uploadKnowledgeChunkApi(
          file.name,
          content,
          "本地文档, " + ext.toUpperCase(),
          "FILE_UPLOAD"
        );
        toast.success(
          `文档「${res.docTitle}」已完成切片并存入数据库（${res.totalChunks} 片）`,
          "文档导入成功"
        );
        await loadChunks();
      } catch (err: any) {
        toast.error(err.message || "上传解析失败", "上传失败");
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };

    reader.onerror = () => {
      toast.error("读取本地文件失败，请检查文件权限", "读取错误");
      setIsUploading(false);
    };

    reader.readAsText(file, "UTF-8");
  };

  // 手动新增知识切片
  const handleSaveManualChunk = async () => {
    if (!manualTitle.trim() || !manualContent.trim()) {
      toast.warning("请填写标题和知识切片正文内容", "表单未完成");
      return;
    }
    try {
      await uploadKnowledgeChunkApi(
        manualTitle.trim(),
        manualContent.trim(),
        manualKeywords.trim() || "手动录入",
        manualCategory
      );
      toast.success(`知识切片《${manualTitle.trim()}》已持久化到数据库！`, "录入成功");
      setIsAddModalOpen(false);
      setManualTitle("");
      setManualKeywords("");
      setManualContent("");
      await loadChunks();
    } catch (err: any) {
      toast.error(err.message || "服务异常", "保存失败");
    }
  };

  // 打开编辑弹窗
  const handleOpenEdit = (chunk: KnowledgeChunkItem) => {
    setEditingChunk(chunk);
    setEditTitle(chunk.docTitle);
    setEditContent(chunk.content);
    setEditKeywords(chunk.keywords || "");
    setEditCategory(chunk.category || "ENTERPRISE");
  };

  // 保存切片编辑更新
  const handleSaveEdit = async () => {
    if (!editingChunk) return;
    if (!editTitle.trim() || !editContent.trim()) {
      toast.warning("标题与正文内容不能为空", "校验失败");
      return;
    }
    setIsSavingEdit(true);
    try {
      await updateKnowledgeChunkApi(editingChunk.id, {
        docTitle: editTitle.trim(),
        content: editContent.trim(),
        keywords: editKeywords.trim(),
        category: editCategory,
      });
      setEditingChunk(null);
      await loadChunks();
      toast.success("制度切片已成功更新并同步数据库！", "更新成功");
    } catch (err: any) {
      toast.error(err.message || "更新失败", "更新异常");
    } finally {
      setIsSavingEdit(false);
    }
  };

  // 删除切片
  const handleDeleteChunk = async (id: string) => {
    try {
      await deleteKnowledgeChunkApi(id);
      setChunks((prev) => prev.filter((c) => c.id !== id));
      toast.success("该知识切片已从数据库中彻底移除", "删除成功");
    } catch (err: any) {
      toast.error(err.message || "删除异常", "删除失败");
    }
  };

  // 真实混合检索测试
  const handleTestSearch = async () => {
    if (!testQuery.trim() || isSearching) return;
    setIsSearching(true);
    setSearchError(null);
    try {
      const results = await searchKnowledgeApi(testQuery.trim());
      setRecallResults(results);
    } catch (err: any) {
      setSearchError(err.message || "检索失败");
    } finally {
      setIsSearching(false);
    }
  };

  const filteredChunks = chunks.filter(
    (c) =>
      c.docTitle.toLowerCase().includes(search.toLowerCase()) ||
      c.content.toLowerCase().includes(search.toLowerCase()) ||
      (c.keywords && c.keywords.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="flex-1 overflow-y-auto p-8 relative scrollbar-hide">
      <div className="max-w-6xl mx-auto space-y-7">
        {/* 顶部标题栏与全局操作按钮 */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                企业制度知识库
              </span>
              <span className="text-xs text-slate-400">· 动态数据库存储 · 全流程可自主编辑</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">企业制度与规章管理</h1>
            <p className="text-xs text-slate-500 mt-1">
              文档与切片全部存入系统数据库，支持上传、手动录入、在线编辑与删除。检索只使用当前数据库中的真实内容。
            </p>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".txt,.md,.markdown,.json,.csv,.sql,.log,.yaml,.yml"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-2xl shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{isUploading ? "正在解析导入..." : "上传本地文档"}</span>
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/80 rounded-2xl shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-600" />
              <span>录入新切片</span>
            </button>
          </div>
        </div>

        {/* ── 真实检索测试实验台：查询当前数据库中的知识切片 ── */}
        <div className="bg-white/90 backdrop-blur-md p-6 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>知识库检索调试台 (测试输入问句，验证数据库知识匹配与召回得分)</span>
            </div>
            <span className="text-[10px] text-emerald-700 font-mono bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              真实数据库查验 · Top-5 召回
            </span>
          </div>

          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={testQuery}
                onChange={(e) => setTestQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleTestSearch()}
                placeholder="输入检索语句，如：差旅住宿报销限额是多少？数据库删除操作有什么规矩？"
                className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
              />
            </div>
            <button
              onClick={handleTestSearch}
              disabled={isSearching}
              className="px-5 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-black disabled:opacity-50 rounded-xl transition flex items-center gap-2 cursor-pointer"
            >
              {isSearching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{isSearching ? "正在查询中..." : "试搜一下知识库"}</span>
            </button>
          </div>

          {searchError && (
            <div className="p-3 text-xs text-red-600 bg-red-50 rounded-xl border border-red-100">
              {searchError}
            </div>
          )}

          {recallResults.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="text-[11px] font-bold text-slate-500">
                数据库命中切片 ({recallResults.length} 条):
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {recallResults.map((item, idx) => (
                  <div
                    key={item.chunkId || idx}
                    className="p-3.5 bg-slate-50/90 rounded-2xl border border-slate-200/80 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-[10px]">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-slate-800">{item.projectName}</span>
                        <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                          {item.section}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          匹配得分: {item.sparseScore}
                        </span>
                        <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          相关度: {typeof item.rrfScore === "number" ? (item.rrfScore * 100).toFixed(0) + "%" : item.rrfScore}
                        </span>
                      </div>
                    </div>
                    <p className="text-slate-600 leading-relaxed font-sans text-[11.5px] bg-white p-2.5 rounded-xl border border-slate-100">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── 模块 3: 知识切片数据库总览表格 (支持搜索过滤、在线编辑、物理删除) ── */}
        <div className="bg-white/90 backdrop-blur-md rounded-[2rem] border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-bold text-slate-800">
                数据库切片清单 ({chunks.length} 个)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索文档标题或内容..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <button
                onClick={loadChunks}
                disabled={loading}
                className="p-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition cursor-pointer"
                title="刷新数据"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {loadError && <div role="alert" className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">读取失败：{loadError}</div>}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-400">
                  <th className="py-3 px-4">切片 ID</th>
                  <th className="py-3 px-4">文档标题</th>
                  <th className="py-3 px-4">分块</th>
                  <th className="py-3 px-4">分类</th>
                  <th className="py-3 px-4">切片预览 (前 80 字)</th>
                  <th className="py-3 px-4">入库时间</th>
                  <th className="py-3 px-4 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredChunks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 space-y-2">
                      <p className="font-bold text-slate-500">数据库暂无知识切片记录</p>
                      <p className="text-xs text-slate-400">
                        您可以点击上方「常用企业制度文档模版」一键导入或下载本地编辑，也可以点击「上传本地文档」或「录入新切片」。
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredChunks.map((chunk) => (
                    <tr key={chunk.id} className="hover:bg-slate-50/80 transition group">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{chunk.id}</td>
                      <td className="py-3 px-4 font-medium text-slate-800 max-w-[180px] truncate" title={chunk.docTitle}>
                        {chunk.docTitle}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md border border-blue-100">
                          #{chunk.chunkIndex} 块
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                          {chunk.category || "ENTERPRISE"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 max-w-[280px] truncate" title={chunk.content}>
                        {chunk.content}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-400">
                        {chunk.createdAt ? new Date(chunk.createdAt).toLocaleString() : "已持久化"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEdit(chunk)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition cursor-pointer"
                            title="在线编辑修改此切片"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteChunk(chunk.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition cursor-pointer"
                            title="从数据库中物理删除"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── 弹窗 1: 手动录入新切片弹窗 ── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-2xl w-full max-w-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" />
                <span>录入知识切片到数据库</span>
              </h2>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">文档标题 / 制度名称</label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="例如：公司差旅管理规定与报销标准"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">所属分类</label>
                  <select
                    value={manualCategory}
                    onChange={(e) => setManualCategory(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:outline-none cursor-pointer"
                  >
                    <option value="ENTERPRISE">ENTERPRISE (企业规章)</option>
                    <option value="FINANCE">FINANCE (财务报销)</option>
                    <option value="SRE_OPS">SRE_OPS (系统运维)</option>
                    <option value="LEGAL">LEGAL (法务合同)</option>
                    <option value="TECH_SPEC">TECH_SPEC (技术规约)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">关键字 (逗号分隔)</label>
                  <input
                    type="text"
                    value={manualKeywords}
                    onChange={(e) => setManualKeywords(e.target.value)}
                    placeholder="差旅, 住宿, 报销标准"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">切片具体正文内容</label>
                <textarea
                  rows={6}
                  value={manualContent}
                  onChange={(e) => setManualContent(e.target.value)}
                  placeholder="输入制度条款正文，AI 在提问时会自动检索匹配此内容..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:outline-none font-sans"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleSaveManualChunk}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-500/20 transition cursor-pointer"
              >
                确认入库
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 弹窗 2: 在线编辑切片弹窗 ── */}
      {editingChunk && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-2xl w-full max-w-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  编辑制度条目 (ID: {editingChunk.id})
                </h2>
              </div>
              <button
                onClick={() => setEditingChunk(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">文档标题 / 制度名称</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">所属分类</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:outline-none cursor-pointer"
                  >
                    <option value="ENTERPRISE">ENTERPRISE (企业规章)</option>
                    <option value="FINANCE">FINANCE (财务报销)</option>
                    <option value="SRE_OPS">SRE_OPS (系统运维)</option>
                    <option value="LEGAL">LEGAL (法务合同)</option>
                    <option value="TECH_SPEC">TECH_SPEC (技术规约)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">关键字 (逗号分隔)</label>
                  <input
                    type="text"
                    value={editKeywords}
                    onChange={(e) => setEditKeywords(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">切片正文内容 (支持修改)</label>
                <textarea
                  rows={8}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:outline-none font-sans text-xs leading-relaxed"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                onClick={() => setEditingChunk(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={isSavingEdit}
                className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20 transition cursor-pointer disabled:opacity-50"
              >
                {isSavingEdit ? "正在保存更新..." : "保存修改并写入数据库"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
