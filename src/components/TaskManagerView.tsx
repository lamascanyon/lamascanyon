import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Cpu,
  HardDrive,
  RefreshCw,
  Server,
  Square,
  Zap,
} from 'lucide-react';
import type { ServiceId, SystemProcessStat, SystemResourceReport } from '../../shared/types';
import type { Lang } from '../i18n';
import { L, XS } from '../i18nExtra';

interface TaskManagerViewProps {
  onStopService: (id: ServiceId) => Promise<void>;
  onKillPid: (pid: number) => Promise<void>;
  lang: Lang;
}

type FilterMode = 'all' | 'service' | 'app';
type SortField = 'memory' | 'cpu' | 'pid';

export const TaskManagerView: React.FC<TaskManagerViewProps> = ({
  onStopService,
  onKillPid,
  lang,
}) => {
  const [report, setReport] = useState<SystemResourceReport | null>(null);
  const [ramHistory, setRamHistory] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sortBy, setSortBy] = useState<SortField>('memory');
  const [busyPid, setBusyPid] = useState<number | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const data = await window.localforge.system.getResourceStats();
      setReport(data);
      setRamHistory((prev) => [...prev.slice(-19), data.appTotalMemMb]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      if (!document.hidden) {
        void loadStats();
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadStats]);

  const filteredProcesses = useMemo(() => {
    if (!report) return [];
    const list = report.processes.filter((p) =>
      filter === 'all' ? true : p.category === filter
    );
    return [...list].sort((a, b) => {
      if (sortBy === 'memory') return b.memoryMb - a.memoryMb;
      if (sortBy === 'cpu') return b.cpuSeconds - a.cpuSeconds || b.cpuPercent - a.cpuPercent;
      return a.pid - b.pid;
    });
  }, [report, filter, sortBy]);

  const sysMemPercent = report
    ? Math.min(100, Math.round((report.system.usedMemMb / Math.max(1, report.system.totalMemMb)) * 100))
    : 0;

  const appMemPercent = report
    ? Math.min(100, Math.round((report.appTotalMemMb / Math.max(1, report.system.totalMemMb)) * 1000) / 10)
    : 0;

  const handleAction = async (proc: SystemProcessStat) => {
    setBusyPid(proc.pid);
    try {
      if (proc.serviceId && proc.serviceId !== 'ngrok') {
        await onStopService(proc.serviceId);
      } else {
        await onKillPid(proc.pid);
      }
      await loadStats();
    } finally {
      setBusyPid(null);
    }
  };

  return (
    <div className="flex h-full flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-100">
            <Activity className="h-5 w-5 text-sky-400" />
            {L(lang, XS.tmTitle)}
          </h2>
          <p className="text-xs text-slate-400">
            {L(lang, XS.tmSub)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAutoRefresh((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              autoRefresh
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-800 text-slate-400'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {autoRefresh ? L(lang, XS.tmLive) : L(lang, XS.tmPaused)}
          </button>
          <button
            onClick={() => void loadStats()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {L(lang, XS.tmRefresh)}
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{L(lang, XS.tmTotalRam)}</span>
            <HardDrive className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div className="text-2xl font-bold text-slate-100">
              {report ? `${report.appTotalMemMb.toFixed(1)} MB` : '—'}
            </div>
            {ramHistory.length > 1 && (
              <svg viewBox="0 0 80 24" className="h-6 w-20 shrink-0 overflow-visible">
                {(() => {
                  const min = Math.min(...ramHistory);
                  const max = Math.max(...ramHistory, min + 1);
                  const pts = ramHistory
                    .map((v, idx) => {
                      const x = (idx / Math.max(1, ramHistory.length - 1)) * 80;
                      const y = 22 - ((v - min) / (max - min)) * 18;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={pts}
                    />
                  );
                })()}
              </svg>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-500 transition-all"
              style={{ width: `${Math.max(2, Math.min(100, appMemPercent * 4))}%` }}
            />
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {L(lang, XS.tmSysShare).replace('{pct}', String(appMemPercent))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{L(lang, XS.tmCpuTitle)}</span>
            <Cpu className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100">
            {report ? `%${report.appTotalCpuPercent.toFixed(1)}` : '—'}
          </div>
          <div className="mt-2 truncate text-[11px] text-slate-400">
            {report ? `${report.system.cpuCount} ${L(lang, XS.tmCores)} · ${report.system.cpuModel}` : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{L(lang, XS.tmActiveProcs)}</span>
            <Server className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100">
            {report ? report.processes.length : '—'}
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            {report
              ? `${report.processes.filter((p) => p.category === 'service').length} ${L(lang, XS.tmSvcBadge)} · ${
                  report.processes.filter((p) => p.category === 'app').length
                } ${L(lang, XS.tmAppBadge)}`
              : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{L(lang, XS.tmSysMem)}</span>
            <HardDrive className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100">
            {report
              ? `${(report.system.usedMemMb / 1024).toFixed(1)} / ${(
                  report.system.totalMemMb / 1024
                ).toFixed(1)} GB`
              : '—'}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-purple-500 transition-all"
              style={{ width: `${sysMemPercent}%` }}
            />
          </div>
          <div className="mt-1 text-[11px] text-slate-400">{L(lang, XS.tmInUse).replace('{pct}', String(sysMemPercent))}</div>
        </div>
      </div>

      {/* Filters & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5">
        <div className="flex items-center gap-1.5 text-xs">
          {(
            [
              ['all', L(lang, XS.tmAll)],
              ['service', L(lang, XS.tmServices)],
              ['app', L(lang, XS.tmAppUi)],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1 font-medium transition ${
                filter === key
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>{L(lang, XS.tmSort)}</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortField)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 outline-none"
          >
            <option value="memory">{L(lang, XS.tmSortMem)}</option>
            <option value="cpu">{L(lang, XS.tmSortCpu)}</option>
            <option value="pid">{L(lang, XS.tmSortPid)}</option>
          </select>
        </div>
      </div>

      {/* Process Table */}
      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-900/70">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 border-b border-slate-800 bg-slate-950 text-[11px] uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">{L(lang, XS.tmColProc)}</th>
              <th className="px-4 py-3">{L(lang, XS.tmColCat)}</th>
              <th className="px-4 py-3">PID</th>
              <th className="px-4 py-3">{L(lang, XS.tmColRam)}</th>
              <th className="px-4 py-3">CPU</th>
              <th className="px-4 py-3 text-right">{L(lang, XS.tmColAct)}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filteredProcesses.map((proc) => {
              const barPct = report
                ? Math.min(100, Math.round((proc.memoryMb / Math.max(1, report.appTotalMemMb)) * 100))
                : 0;
              return (
                <tr key={`${proc.category}-${proc.pid}`} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-100">{proc.role}</div>
                    <div className="font-mono text-[11px] text-slate-400">{proc.name}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        proc.category === 'service'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {proc.category === 'service' ? L(lang, XS.tmSvcBadge) : L(lang, XS.tmAppBadge)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300">{proc.pid}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-20 font-mono font-semibold text-slate-100">
                        {proc.memoryMb.toFixed(1)} MB
                      </span>
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-sky-500"
                          style={{ width: `${Math.max(3, barPct)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300">
                    {proc.category === 'app'
                      ? `%${proc.cpuPercent.toFixed(1)}`
                      : `${proc.cpuSeconds.toFixed(1)}s`}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {proc.category === 'service' ? (
                      <button
                        disabled={busyPid === proc.pid}
                        onClick={() => void handleAction(proc)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/25 disabled:opacity-50"
                      >
                        <Square className="h-3 w-3" />
                        {L(lang, XS.tmStop)}
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">{L(lang, XS.tmCore)}</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {filteredProcesses.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  {L(lang, XS.tmEmpty)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
