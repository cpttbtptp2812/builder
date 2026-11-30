import React, { useState } from "react";
import { setPlatformAdminApiKey, verifyPlatformAdminApiKey } from "../services/api";

export default function AdminAccessGate({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!apiKey.trim() || checking) return;
    setChecking(true);
    setError("");
    try {
      await verifyPlatformAdminApiKey(apiKey);
      setPlatformAdminApiKey(apiKey);
      onAuthenticated();
    } catch (cause) {
      setPlatformAdminApiKey("");
      setError(cause instanceof Error ? cause.message : "管理员验证失败");
    } finally {
      setChecking(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 px-5 py-10">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500 text-white font-black">OA</div>
          <div>
            <h1 className="text-xl font-bold text-white">OwnAgent 管理访问</h1>
            <p className="mt-1 text-xs text-slate-400">平台管理密钥验证</p>
          </div>
        </div>
        <label htmlFor="platform-admin-key" className="mb-2 block text-sm font-semibold text-slate-200">平台管理员 API Key</label>
        <input
          id="platform-admin-key"
          type="password"
          autoComplete="current-password"
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
          placeholder="输入服务端配置的管理员密钥"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-indigo-400"
        />
        {error && <p role="alert" className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}
        <button
          type="submit"
          disabled={!apiKey.trim() || checking}
          className="mt-5 w-full rounded-xl bg-indigo-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {checking ? "验证中…" : "验证并进入"}
        </button>
        <p className="mt-5 text-xs leading-relaxed text-slate-400">
          密钥仅保存在当前页面内存中，刷新页面后需要重新验证。服务端必须配置环境变量 <code className="text-slate-200">OWNAGENT_ADMIN_API_KEY</code>。
        </p>
      </form>
    </main>
  );
}
