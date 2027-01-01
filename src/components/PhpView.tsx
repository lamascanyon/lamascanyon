import React, { useEffect, useState } from 'react';
import {
  Sliders,
  Search,
  FileCode2,
  Save,
  Download,
  Loader2,
  Check,
  Package,
  RotateCw,
} from 'lucide-react';
import type {
  PhpExtension,
  PhpIniSettings,
  PhpReleaseOption,
  ToolPackageOption,
} from '../../shared/types';
import type { Translations } from '../i18n';

interface PhpViewProps {
  onBinariesChanged?: () => Promise<void>;
  onRestartWebServer?: () => Promise<void>;
  t: Translations['php'];
}

export const PhpView: React.FC<PhpViewProps> = ({
  onBinariesChanged,
  onRestartWebServer,
  t,
}) => {
  const [subTab, setSubTab] = useState<'config' | 'packages'>('config');
  const [extensions, setExtensions] = useState<PhpExtension[]>([]);
  const [settings, setSettings] = useState<PhpIniSettings>({
    memoryLimit: '512M',
    uploadMaxFilesize: '64M',
    postMaxSize: '64M',
    maxExecutionTime: '60',
    displayErrors: true,
  });
  const [search, setSearch] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [needsRestart, setNeedsRestart] = useState(false);

  const [releases, setReleases] = useState<PhpReleaseOption[]>([]);
  const [loadingReleases, setLoadingReleases] = useState(false);
  const [installingUrl, setInstallingUrl] = useState<string | null>(null);
  const [customUrl, setCustomUrl] = useState('');
  const [installMsg, setInstallMsg] = useState<string | null>(null);

  const [packages, setPackages] = useState<ToolPackageOption[]>([]);
  const [installingPkg, setInstallingPkg] = useState<string | null>(null);
  const [installingStack, setInstallingStack] = useState(false);
  const [stackInstalled, setStackInstalled] = useState(false);
  const [stackStatus, setStackStatus] = useState<{ step: string; percent: number } | null>(null);

  useEffect(() => {
    return window.localforge.packages.onStackProgress((info) => {
      setStackStatus(info);
    });
  }, []);

  const [xdebug, setXdebug] = useState<{ available: boolean; enabled: boolean }>({
    available: false,
    enabled: false,
  });

  const load = async () => {
    const [exts, ini, xd, pkgs, stackOk] = await Promise.all([
      window.localforge.php.getExtensions(),
      window.localforge.php.getSettings(),
      window.localforge.php.getXdebugStatus(),
      window.localforge.packages.listToolPackages(),
      window.localforge.packages.isDefaultStackInstalled(),
    ]);
    setExtensions(exts);
    setSettings(ini);
    setXdebug(xd);
    setPackages(pkgs);
    setStackInstalled(stackOk);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleToggle = async (name: string, current: boolean) => {
    await window.localforge.php.toggleExtension(name, !current);
    setExtensions((prev) =>
      prev.map((ext) => (ext.name === name ? { ...ext, enabled: !current } : ext))
    );
    setNeedsRestart(true);
  };

  const handleToggleXdebug = async () => {
    const next = !xdebug.enabled;
    await window.localforge.php.toggleXdebug(next);
    setXdebug((prev) => ({ ...prev, enabled: next }));
    setNeedsRestart(true);
    setSavedMsg(`Xdebug ${next ? 'açıldı' : 'kapatıldı'} (port 9003).`);
    setTimeout(() => setSavedMsg(null), 3000);
  };

  const handleSaveIni = async (e: React.FormEvent) => {
    e.preventDefault();
    await window.localforge.php.updateSettings(settings);
    setNeedsRestart(true);
    setSavedMsg(t.savedIniMsg);
    setTimeout(() => setSavedMsg(null), 3000);
  };

  const loadReleases = async () => {
    setLoadingReleases(true);
    try {
      const list = await window.localforge.packages.listPhpReleases();
      setReleases(list);
    } finally {
      setLoadingReleases(false);
    }
  };

  const handleInstallPhp = async (url: string) => {
    if (!url.trim()) return;
    setInstallingUrl(url);
    setInstallMsg(null);
    try {
      const folder = await window.localforge.packages.installPhp(url.trim());
      setInstallMsg(`PHP kuruldu: ${folder} (Servisler sekmesinden seçebilirsiniz)`);
      setCustomUrl('');
      await loadReleases();
      if (onBinariesChanged) await onBinariesChanged();
    } catch (err) {
      setInstallMsg(`Hata: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setInstallingUrl(null);
    }
  };

  const handleInstallPkg = async (id: ToolPackageOption['id']) => {
    setInstallingPkg(id);
    try {
      await window.localforge.packages.installToolPackage(id);
      const [pkgs, stackOk] = await Promise.all([
        window.localforge.packages.listToolPackages(),
        window.localforge.packages.isDefaultStackInstalled(),
      ]);
      setPackages(pkgs);
      setStackInstalled(stackOk);
      if (onBinariesChanged) await onBinariesChanged();
    } finally {
      setInstallingPkg(null);
    }
  };

  const handleInstallDefaultStack = async () => {
    setInstallingStack(true);
    setInstallMsg(null);
    try {
      await window.localforge.packages.installDefaultStack();
      const [pkgs, stackOk] = await Promise.all([
        window.localforge.packages.listToolPackages(),
        window.localforge.packages.isDefaultStackInstalled(),
      ]);
      setPackages(pkgs);
      setStackInstalled(stackOk);
      if (onBinariesChanged) await onBinariesChanged();
      setInstallMsg('Yerleşik servisler (PHP, Nginx, MySQL 8.4, Composer, Mailpit, phpMyAdmin 6) kuruldu.');
    } catch (err) {
      setInstallMsg(`Hata: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setInstallingStack(false);
      setStackStatus(null);
    }
  };

  const filtered = extensions.filter((e) =>
    e.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-full flex-col gap-5">
      {/* Unified Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">{t.title}</h2>
          <p className="text-xs text-slate-400">{t.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {needsRestart && onRestartWebServer && (
            <button
              onClick={async () => {
                await onRestartWebServer();
                setNeedsRestart(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              <RotateCw className="h-3.5 w-3.5" />
              {t.restartWeb}
            </button>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs">
            <button
              onClick={() => setSubTab('config')}
              className={`rounded-md px-3 py-1.5 font-medium transition ${
                subTab === 'config' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.tabConfig}
            </button>
            <button
              onClick={() => setSubTab('packages')}
              className={`rounded-md px-3 py-1.5 font-medium transition ${
                subTab === 'packages' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.tabPackages}
            </button>
          </div>
        </div>
      </div>

      {subTab === 'config' ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-3">
          {/* php.ini Quick Settings */}
          <form
            onSubmit={handleSaveIni}
            className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-1"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <Sliders className="h-4 w-4 text-sky-400" />
                  {t.iniTitle}
                </div>
                <button
                  type="button"
                  onClick={() => window.localforge.php.openIni()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
                >
                  <FileCode2 className="h-3 w-3" />
                  {t.openIni}
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block text-slate-400">memory_limit</label>
                  <input
                    value={settings.memoryLimit}
                    onChange={(e) => setSettings({ ...settings, memoryLimit: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">upload_max_filesize</label>
                  <input
                    value={settings.uploadMaxFilesize}
                    onChange={(e) => setSettings({ ...settings, uploadMaxFilesize: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">post_max_size</label>
                  <input
                    value={settings.postMaxSize}
                    onChange={(e) => setSettings({ ...settings, postMaxSize: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">max_execution_time</label>
                  <input
                    value={settings.maxExecutionTime}
                    onChange={(e) => setSettings({ ...settings, maxExecutionTime: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
                <label className="flex items-center gap-2 pt-1 text-slate-300">
                  <input
                    type="checkbox"
                    checked={settings.displayErrors}
                    onChange={(e) => setSettings({ ...settings, displayErrors: e.target.checked })}
                    className="h-4 w-4 accent-sky-500"
                  />
                  display_errors = On
                </label>
                <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
                  <div>
                    <div className="font-medium text-slate-200">Xdebug (Port 9003)</div>
                    <div className="text-[10px] text-slate-500">
                      {xdebug.available ? t.xdebugDetected : t.xdebugManageIni}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleXdebug}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      xdebug.enabled
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {xdebug.enabled ? t.xdebugActive : t.xdebugClosed}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {savedMsg && (
                <div className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
                  {savedMsg}
                </div>
              )}
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                <Save className="h-3.5 w-3.5" />
                {t.saveSettings}
              </button>
            </div>
          </form>

          {/* Extensions List */}
          <div className="flex min-h-0 flex-col rounded-xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">{t.extensionsTitle}</h3>
                <p className="text-xs text-slate-400">
                  {t.extTotal} {extensions.length} ({extensions.filter((e) => e.enabled).length} {t.extActive})
                </p>
              </div>
              <div className="relative">
                <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  placeholder={t.searchExt}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-100 outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-xs text-slate-500">
                {t.extEmpty}
              </div>
            ) : (
              <div className="grid flex-1 grid-cols-2 content-start gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                {filtered.map((ext) => (
                  <button
                    key={ext.name}
                    onClick={() => handleToggle(ext.name, ext.enabled)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                      ext.enabled
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate font-mono">{ext.name}</span>
                    <span
                      className={`ml-2 h-2 w-2 shrink-0 rounded-full ${
                        ext.enabled ? 'bg-emerald-400' : 'bg-slate-700'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-5 overflow-y-auto pr-1">
          {/* Package Hub */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Package className="h-4 w-4 text-sky-400" />
                {t.toolsTitle}
              </div>
              {stackInstalled ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                  <Check className="h-3.5 w-3.5" />
                  Yerleşik Servisler Kurulu
                </span>
              ) : (
                <button
                  type="button"
                  disabled={installingStack || installingPkg !== null}
                  onClick={() => void handleInstallDefaultStack()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {installingStack ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  {installingStack && stackStatus
                    ? `${stackStatus.step} (%${stackStatus.percent})`
                    : 'Yerleşik Servisleri Kur (PHP + Nginx + MySQL)'}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-100">
                      {pkg.name}{' '}
                      <span className="font-mono text-[10px] text-slate-500">v{pkg.version}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{pkg.description}</div>
                  </div>
                  {pkg.installed ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300">
                      <Check className="h-3 w-3" />
                      {t.installed}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={installingPkg !== null}
                      onClick={() => handleInstallPkg(pkg.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-500 disabled:opacity-40"
                    >
                      {installingPkg === pkg.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Download className="h-3 w-3" />
                      )}
                      {t.install}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Quick PHP Version Installer */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">{t.quickPhpTitle}</h3>
                <p className="text-xs text-slate-400">{t.quickPhpDesc}</p>
              </div>
              <button
                type="button"
                disabled={loadingReleases}
                onClick={loadReleases}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
              >
                {loadingReleases ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {t.listVersions}
              </button>
            </div>

            <div className="mb-4 flex gap-2">
              <input
                type="url"
                placeholder={t.customUrlPlaceholder}
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
              />
              <button
                type="button"
                disabled={!customUrl.trim() || installingUrl !== null}
                onClick={() => handleInstallPhp(customUrl)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              >
                {t.installFromUrl}
              </button>
            </div>

            {installMsg && (
              <div className="mb-3 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
                {installMsg}
              </div>
            )}

            {releases.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {releases.map((rel) => (
                  <div
                    key={rel.filename}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-100">
                        PHP {rel.version}{' '}
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-sky-300">
                          {rel.variant}
                        </span>
                      </div>
                      <div className="mt-0.5 max-w-[190px] truncate font-mono text-[10px] text-slate-500">
                        {rel.filename}
                      </div>
                    </div>
                    {rel.installed ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300">
                        <Check className="h-3 w-3" />
                        {t.installed}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={installingUrl !== null}
                        onClick={() => handleInstallPhp(rel.url)}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
                      >
                        {installingUrl === rel.url ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Download className="h-3 w-3" />
                        )}
                        {t.install}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
