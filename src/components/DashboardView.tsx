import React from 'react';
import {
  Play,
  Square,
  RotateCw,
  AlertTriangle,
  Globe,
  Terminal,
  Database,
  FolderOpen,
  Cpu,
} from 'lucide-react';
import type {
  AppConfig,
  BinaryCategory,
  BinaryVersion,
  ServiceId,
  ServiceInfo,
  WebServerType,
} from '../../shared/types';

interface DashboardViewProps {
  config: AppConfig;
  services: ServiceInfo[];
  binaries: Record<BinaryCategory, BinaryVersion[]>;
  busy: boolean;
  onStartAll: () => void;
  onStopAll: () => void;
  onServiceAction: (id: ServiceId, action: 'start' | 'stop' | 'restart') => void;
  onVersionChange: (category: keyof AppConfig['activeVersions'], versionName: string) => void;
  onWebServerChange: (server: WebServerType) => void;
  onOpenExternal: (url: string) => void;
  onOpenPath: (p: string) => void;
  onOpenTerminal: () => void;
  onOpenHeidiSql: () => void;
  onKillPortOwner: (pid: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  config,
  services,
  binaries,
  busy,
  onStartAll,
  onStopAll,
  onServiceAction,
  onVersionChange,
  onWebServerChange,
  onOpenExternal,
  onOpenPath,
  onOpenTerminal,
  onOpenHeidiSql,
  onKillPortOwner,
}) => {
  const anyRunning = services.some((s) => s.status === 'running' || s.status === 'starting');

  const runtimeSelectors: Array<{
    key: keyof AppConfig['activeVersions'];
    label: string;
  }> = [
    { key: 'php', label: 'PHP' },
    { key: 'apache', label: 'Apache' },
    { key: 'nginx', label: 'Nginx' },
    { key: 'mysql', label: 'MySQL' },
    { key: 'nodejs', label: 'Node.js' },
    { key: 'python', label: 'Python' },
    { key: 'redis', label: 'Redis' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            disabled={busy}
            onClick={onStartAll}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            Tümünü Başlat
          </button>
          <button
            disabled={busy || !anyRunning}
            onClick={onStopAll}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600/90 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500 disabled:opacity-40"
          >
            <Square className="h-4 w-4 fill-current" />
            Tümünü Durdur
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onOpenExternal(`http://localhost:${config.ports.http}`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Globe className="h-3.5 w-3.5 text-sky-400" />
            Web
          </button>
          <button
            onClick={onOpenHeidiSql}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Database className="h-3.5 w-3.5 text-amber-400" />
            Veritabanı
          </button>
          <button
            onClick={onOpenTerminal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Terminal className="h-3.5 w-3.5 text-emerald-400" />
            Terminal
          </button>
          <button
            onClick={() => onOpenPath(config.wwwRoot)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <FolderOpen className="h-3.5 w-3.5 text-violet-400" />
            Root (www)
          </button>
        </div>
      </div>

      {/* Active Web Server & Runtime Switchers */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Cpu className="h-4 w-4 text-sky-400" />
            Aktif Sürüm & Web Sunucu Seçimi
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs">
            <button
              onClick={() => onWebServerChange('apache')}
              className={`rounded-md px-3 py-1 font-medium transition ${
                config.webServer === 'apache'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Apache
            </button>
            <button
              onClick={() => onWebServerChange('nginx')}
              className={`rounded-md px-3 py-1 font-medium transition ${
                config.webServer === 'nginx'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Nginx
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {runtimeSelectors.map(({ key, label }) => {
            const list = binaries[key] ?? [];
            const currentVal = config.activeVersions[key] || '';
            return (
              <div key={key} className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  {label}
                </div>
                <select
                  value={currentVal}
                  disabled={list.length === 0}
                  onChange={(e) => onVersionChange(key, e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500 disabled:opacity-50"
                >
                  {list.length === 0 ? (
                    <option value="">Bulunamadı</option>
                  ) : (
                    list.map((v) => (
                      <option key={v.id} value={v.name}>
                        {v.version} ({v.name})
                      </option>
                    ))
                  )}
                </select>
              </div>
            );
          })}
        </div>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {services.map((svc) => {
          const isRunning = svc.status === 'running';
          const isError = svc.status === 'error';
          const dotColor = isRunning
            ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
            : isError
            ? 'bg-rose-500'
            : 'bg-slate-600';

          return (
            <div
              key={svc.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-slate-700"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">{svc.name}</h3>
                      <p className="text-xs text-slate-400">
                        Sürüm: <span className="text-slate-300">{svc.version}</span> · Port:{' '}
                        <span className="font-mono text-sky-400">{svc.port}</span>
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      isRunning
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : isError
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isRunning ? `Çalışıyor (PID ${svc.pid})` : isError ? 'Hata' : 'Durduruldu'}
                  </span>
                </div>

                {svc.portBusyByOther && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-300">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Port {svc.port} dolu
                        {svc.portOwner
                          ? `: ${svc.portOwner.name} (PID ${svc.portOwner.pid})`
                          : ' (başka işlem)'}
                      </span>
                    </div>
                    {svc.portOwner && (
                      <button
                        onClick={() => onKillPortOwner(svc.portOwner!.pid)}
                        className="shrink-0 rounded bg-rose-600/90 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-500"
                      >
                        Sonlandır
                      </button>
                    )}
                  </div>
                )}

                {svc.lastError && (
                  <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300">
                    {svc.lastError}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-3">
                {!isRunning ? (
                  <button
                    onClick={() => onServiceAction(svc.id, 'start')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600/90 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Başlat
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => onServiceAction(svc.id, 'stop')}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600/90 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Durdur
                    </button>
                    <button
                      onClick={() => onServiceAction(svc.id, 'restart')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                      title="Yeniden Başlat"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                {svc.id === 'mailpit' && isRunning && (
                  <button
                    onClick={() => onOpenExternal(`http://127.0.0.1:${config.ports.mailpitUi}`)}
                    className="inline-flex items-center justify-center rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
                  >
                    UI Aç
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
