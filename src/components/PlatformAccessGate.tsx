import React, { useEffect, useState } from "react";
import { clearPlatformApiKey, getPlatformApiKey, setPlatformApiKey, verifyPlatformApiKey } from "../services/api";

interface PlatformAccessGateProps {
  onAuthenticated: () => void;
}

export default function PlatformAccessGate({ onAuthenticated }: PlatformAccessGateProps) {
  const [key, setKey] = useState("");
  const [checkingStoredKey, setCheckingStoredKey] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const stored = getPlatformApiKey();
    if (!stored) {
      setCheckingStoredKey(false);
      return;
    }
    verifyPlatformApiKey(stored)
      .then(onAuthenticated)
      .catch((reason: unknown) => {
        clearPlatformApiKey();
        setError(reason instanceof Error ? reason.message : "平台认证失败，请重新输入密钥");
      })
      .finally(() => setCheckingStoredKey(false));
  }, [onAuthenticated]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await verifyPlatformApiKey(key);
      setPlatformApiKey(key.trim());
      onAuthenticated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "平台认证失败");
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingStoredKey) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-sm text-slate-300">
        正在验证平台访问权限…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-5 py-10">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white text-lg font-black">O</div>
          <div>
            <div className="text-lg font-bold text-white">OwnAgent</div>
            <div className="text-xs text-slate-400">Platform access</div>
          </div>
        </div>
        <h1 className="text-xl font-bold text-white">验证平台访问权限</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          输入部署管理员配置的平台访问密钥。密钥仅保存在当前浏览器会话中，并通过 HTTPS 请求发送到后端验证。
        </p>
        <label className="mt-6 block text-xs font-semibold text-slate-300" htmlFor="platform-access-key">平台访问密钥</label>
        <input
          id="platform-access-key"
          type="password"
          autoComplete="current-password"
          value={key}
          onChange={(event) => setKey(event.target.value)}
          placeholder="输入 OWNAGENT_PLATFORM_API_KEY"
          className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
        />
        {error && <div role="alert" className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs leading-5 text-rose-200">{error}</div>}
        <button
          type="submit"
          disabled={submitting || !key.trim()}
          className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "正在验证…" : "验证并进入工作台"}
        </button>
        <p className="mt-5 text-[11px] leading-5 text-slate-500">
          平台密钥用于管理 Studio 资源；Agent API Key 仅用于 Agent SDK 与运行时接口，两者不能互换。
        </p>
      </form>
    </div>
  );
}
