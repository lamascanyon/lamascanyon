import React, { useEffect, useState } from 'react';
import {
  Play,
  Square,
  RotateCw,
  AlertTriangle,
  Globe,
  Terminal,
  Database,
  FolderOpen,
  Clock,
  FileText,
  Sparkles,
  Plus,
  RefreshCw,
  FolderArchive,
  X,
  Code2,
  ExternalLink,
} from 'lucide-react';
import type {
  AppConfig,
  BinaryCategory,
  BinaryVersion,
  ServiceId,
  ServiceInfo,
  VirtualHost,
  WebServerType,
} from '../../shared/types';
import type { Lang, Translations } from '../i18n';
import { L, XS } from '../i18nExtra';

interface DashboardViewProps {
  config: AppConfig;
  services: ServiceInfo[];
  binaries: Record<BinaryCategory, BinaryVersion[]>;
  sites: VirtualHost[];
  busy: boolean;
  onStartAll: () => void;
  onStopAll: () => void;
  onServiceAction: (id: ServiceId, action: 'start' | 'stop' | 'restart') => void;
  onVersionChange: (category: keyof AppConfig['activeVersions'], versionName: string) => void;
  onWebServerChange: (server: WebServerType) => void;
  onOpenExternal: (url: string) => void;
  onOpenPath: (p: string) => void;
  onOpenTerminal: (cwd?: string) => void;
  onOpenVsCode: (p: string) => void;
  onOpenHeidiSql: () => void;
  onKillPortOwner: (pid: number) => void;
  onGoToPackages: () => void;
  onGoToLogs: () => void;
  onRescanBinaries: () => Promise<void>;
  t: Translations['dashboard'];
  lang: Lang;
}

function formatUptime(startedAt: number | null, now: number): string {
  if (!startedAt) return '';
  const totalSec = Math.max(0, Math.floor((now - startedAt) / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  config,
  services,
  binaries,
  sites,
  busy,
  onStartAll,
  onStopAll,
  onServiceAction,
  onVersionChange,
  onWebServerChange,
  onOpenExternal,
  onOpenPath,
  onOpenTerminal,
  onOpenVsCode,
  onOpenHeidiSql,
  onKillPortOwner,
  onGoToPackages,
  onGoToLogs,
  onRescanBinaries,
  t,
  lang,
}) => {
  const anyRunning = services.some((s) => s.status === 'running' || s.status === 'starting');
  const [now, setNow] = useState(Date.now());
  const [showAddModal, setShowAddModal] = useState(false);
  const [importCat, setImportCat] = useState<'php' | 'apache' | 'nginx' | 'mysql' | 'nodejs' | 'python' | 'redis'>('php');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (!anyRunning) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [anyRunning]);

  const missingCoreBinaries =
    (binaries.php?.length ?? 0) === 0 ||
    ((binaries.apache?.length ?? 0) === 0 && (binaries.nginx?.length ?? 0) === 0);

  const handleImport = async (mode: 'dir' | 'zip') => {
    setImportError(null);
    const chosen =
      mode === 'dir'
        ? await window.localforge.config.pickDirectory(`Select ${importCat} folder`)
        : await window.localforge.config.pickZipFile(`Select ${importCat} .zip`);
    if (!chosen) return;
    setImporting(true);
    try {
      await window.localforge.packages.importLocalRuntime(importCat, chosen);
      await onRescanBinaries();
      setShowAddModal(false);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    } finally {
      setImporting(false);
    }
  };

  // Show only the selected web server + installed/running services so the grid stays clean
  const visibleServices = services.filter((svc) => {
    if (svc.id === 'apache' && config.webServer !== 'apache' && svc.status !== 'running') return false;
    if (svc.id === 'nginx' && config.webServer !== 'nginx' && svc.status !== 'running') return false;
    if (svc.id === 'iisexpress' && config.webServer !== 'iisexpress' && svc.status !== 'running') return false;
    if (svc.version === 'N/A' && svc.status === 'stopped') return false;
    return true;
  });

  const runtimeSelectors: Array<{ key: keyof AppConfig['activeVersions']; label: string }> = [
    { key: 'php', label: 'PHP' },
    {
      key: config.webServer,
      label: config.webServer === 'apache' ? 'Apache' : config.webServer === 'nginx' ? 'Nginx' : 'IIS Express',
    },
    { key: 'mysql', label: 'MySQL' },
    { key: 'nodejs', label: 'Node.js' },
    { key: 'python', label: 'Python' },
  ];

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Clean Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            disabled={busy}
            onClick={onStartAll}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {t.startAll}
          </button>
          <button
            disabled={busy || !anyRunning}
            onClick={onStopAll}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-40"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            {t.stopAll}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => {
              const useHttps = config.sslEnabled && config.webServer !== 'iisexpress';
              const url = useHttps
                ? `https://localhost${config.ports.https === 443 ? '' : `:${config.ports.https}`}`
                : `http://localhost${config.ports.http === 80 ? '' : `:${config.ports.http}`}`;
              onOpenExternal(url);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Globe className="h-3.5 w-3.5 text-sky-400" />
            {t.web}
          </button>
          <button
            onClick={onOpenHeidiSql}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Database className="h-3.5 w-3.5 text-amber-400" />
            {t.database}
          </button>
          <button
            onClick={() => onOpenTerminal()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Terminal className="h-3.5 w-3.5 text-emerald-400" />
            {t.terminal}
          </button>
          <button
            onClick={() => onOpenPath(config.wwwRoot)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <FolderOpen className="h-3.5 w-3.5 text-violet-400" />
            {t.root}
          </button>
        </div>
      </div>

      {missingCoreBinaries && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <h3 className="text-xs font-semibold text-slate-100">{t.onboardingTitle}</h3>
              <p className="text-[11px] text-slate-300">{t.onboardingDesc}</p>
            </div>
          </div>
          <button
            onClick={onGoToPackages}
            className="rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
          >
            {t.onboardingBtn}
          </button>
        </div>
      )}

      {/* Compact Runtime & Web Server Bar */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-200">{t.activeVersions}</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                setImportError(null);
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
            >
              <Plus className="h-3 w-3 text-emerald-400" />
              {t.addVersion}
            </button>
            <button
              onClick={() => void onRescanBinaries()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
              title={t.rescan}
            >
              <RefreshCw className="h-3 w-3 text-sky-400" />
              {t.rescan}
            </button>
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
              <button
                onClick={() => onWebServerChange('apache')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  config.webServer === 'apache'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Apache
              </button>
              <button
                onClick={() => onWebServerChange('nginx')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  config.webServer === 'nginx'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Nginx
              </button>
              <button
                onClick={() => onWebServerChange('iisexpress')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  config.webServer === 'iisexpress'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                IIS Express
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {runtimeSelectors.map(({ key, label }) => {
            const list = binaries[key] ?? [];
            const currentVal = config.activeVersions[key] || '';
            return (
              <div key={key} className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
                <span className="text-[11px] font-semibold text-slate-400">{label}</span>
                <select
                  value={currentVal}
                  disabled={list.length === 0}
                  onChange={(e) => onVersionChange(key, e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-xs font-medium text-slate-100 outline-none disabled:opacity-50"
                >
                  {list.length === 0 ? (
                    <option value="">{t.notFound}</option>
                  ) : (
                    list.map((v) => (
                      <option key={v.id} value={v.name} className="bg-slate-900 text-slate-100">
                        {v.version}
                      </option>
                    ))
                  )}
                </select>
              </div>
            );
          })}
        </div>
      </div>

      {/* Airy Service Cards Grid */}
      <div className="grid flex-1 grid-cols-1 content-start gap-4 overflow-y-auto pr-1 md:grid-cols-2 xl:grid-cols-3">
        {visibleServices.map((svc) => {
          const isRunning = svc.status === 'running';
          const isError = svc.status === 'error';
          const dotColor = isRunning
            ? 'bg-emerald-400'
            : isError
            ? 'bg-rose-500'
            : 'bg-slate-600';

          return (
            <div
              key={svc.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotColor}`} />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">{svc.name}</h3>
                      <p className="text-xs text-slate-400">
                        v{svc.version} · <span className="font-mono text-sky-400">:{svc.port}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        isRunning
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : isError
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isRunning ? `PID ${svc.pid}` : isError ? t.error : t.stopped}
                    </span>
                    {isRunning && svc.startedAt && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                        <Clock className="h-2.5 w-2.5 text-emerald-400" />
                        {formatUptime(svc.startedAt, now)}
                      </span>
                    )}
                  </div>
                </div>

                {svc.portBusyByOther && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-300">
                    <div className="flex items-center gap-1.5 truncate">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {t.portBusy.replace('{port}', String(svc.port))}
                        {svc.portOwner ? ` (${svc.portOwner.name})` : ''}
                      </span>
                    </div>
                    {svc.portOwner && (
                      <button
                        onClick={() => onKillPortOwner(svc.portOwner!.pid)}
                        className="shrink-0 rounded bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-500"
                      >
                        {t.kill}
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

              <div className="mt-4 flex items-center gap-2 pt-2">
                {!isRunning ? (
                  <button
                    onClick={() => onServiceAction(svc.id, 'start')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {t.start}
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => onServiceAction(svc.id, 'stop')}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      {t.stop}
                    </button>
                    <button
                      onClick={() => onServiceAction(svc.id, 'restart')}
                      className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                      title={t.restart}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <button
                  onClick={onGoToLogs}
                  className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
                  title={t.logs}
                >
                  <FileText className="h-3.5 w-3.5" />
                </button>
                {svc.id === 'mailpit' && isRunning && (
                  <button
                    onClick={() => onOpenExternal(`http://127.0.0.1:${config.ports.mailpitUi}`)}
                    className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
                  >
                    {t.openUi}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Projects Strip */}
      {sites.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-slate-300">
            <span className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-sky-400" />
              {L(lang, XS.quickProjects)}
            </span>
            <span className="font-mono text-[11px] text-slate-500">{sites.length} {L(lang, XS.projectCount)}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {sites.slice(0, 4).map((site) => {
              const useHttps = site.sslEnabled && config.sslEnabled && config.webServer !== 'iisexpress';
              const siteUrl = useHttps
                ? `https://${site.domain}${config.ports.https === 443 ? '' : `:${config.ports.https}`}`
                : `http://${site.domain}${config.ports.http === 80 ? '' : `:${config.ports.http}`}`;
              return (
                <div
                  key={site.name}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-100">{site.name}</div>
                    <div className="truncate font-mono text-[10px] text-sky-400">{site.domain}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenExternal(siteUrl)}
                      title={siteUrl}
                      className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-sky-400"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenVsCode(site.rootPath)}
                      title={L(lang, XS.openInVsCodeTip)}
                      className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-sky-400"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTerminal(site.rootPath)}
                      title={L(lang, XS.openInCmderTip)}
                      className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-emerald-400"
                    >
                      <Terminal className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Local Version Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <FolderArchive className="h-4 w-4 text-sky-400" />
                {t.addVersion}
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 text-xs">
              <div>
                <label className="mb-1.5 block font-medium text-slate-300">Runtime / Servis</label>
                <select
                  value={importCat}
                  onChange={(e) => setImportCat(e.target.value as typeof importCat)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
                >
                  <option value="php">PHP</option>
                  <option value="apache">Apache</option>
                  <option value="nginx">Nginx</option>
                  <option value="mysql">MySQL / MariaDB</option>
                  <option value="nodejs">Node.js</option>
                  <option value="python">Python</option>
                  <option value="redis">Redis</option>
                </select>
              </div>
              {importError && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-rose-300">
                  {importError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  disabled={importing}
                  onClick={() => handleImport('dir')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  {L(lang, XS.chooseFolder)}
                </button>
                <button
                  disabled={importing}
                  onClick={() => handleImport('zip')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                >
                  <FolderArchive className="h-3.5 w-3.5 text-amber-400" />
                  {L(lang, XS.chooseZip)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
