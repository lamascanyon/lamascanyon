import React, { useState } from 'react';
import QRCode from 'qrcode';
import {
  Globe,
  ShieldCheck,
  RefreshCw,
  FolderOpen,
  ExternalLink,
  Share2,
  Copy,
  Check,
  Square,
  FileText,
  X,
  Wand2,
  Plus,
  Rocket,
  Loader2,
  CheckCircle2,
  Search,
  QrCode,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import type { AppConfig, QuickAppRequest, TunnelInfo, VirtualHost } from '../../shared/types';
import type { Translations } from '../i18n';

interface SitesViewProps {
  config: AppConfig;
  sites: VirtualHost[];
  tunnel: TunnelInfo;
  onSyncAll: (updateHosts: boolean) => Promise<void>;
  onTrustCA: () => Promise<void>;
  onOpenExternal: (url: string) => void;
  onOpenPath: (p: string) => void;
  onStartTunnel: (port: number, domain: string) => Promise<void>;
  onStopTunnel: () => Promise<void>;
  onCreateApp: (req: QuickAppRequest) => Promise<{ projectPath: string; domain: string }>;
  onDeleteProject: (siteName: string) => Promise<void>;
  t: Translations['sites'];
}

const TEMPLATES: Array<{
  id: QuickAppRequest['template'];
  name: string;
  desc: string;
}> = [
  { id: 'blank', name: 'Blank PHP', desc: 'Temiz index.php başlangıç projesi' },
  { id: 'laravel', name: 'Laravel', desc: 'Composer ile en güncel Laravel kurulumu' },
  { id: 'wordpress', name: 'WordPress', desc: 'WordPress son sürümü indirip kurar' },
  { id: 'symfony', name: 'Symfony', desc: 'Composer ile Symfony Skeleton projesi' },
  { id: 'codeigniter', name: 'CodeIgniter 4', desc: 'Hafif ve hızlı CodeIgniter 4 başlangıcı' },
  { id: 'tailwind-html', name: 'Tailwind HTML', desc: 'Modern Tailwind CSS statik başlangıç sayfası' },
  { id: 'vite-react', name: 'Vite + React (TS)', desc: 'Modern React & TypeScript projesi' },
  { id: 'node-express', name: 'Node.js Express', desc: 'Hazır Express API başlangıç şablonu' },
  { id: 'python-flask', name: 'Python Flask', desc: 'Hafif Python Flask web & API şablonu' },
  { id: 'aspx', name: 'ASP.NET (.aspx)', desc: 'IIS Express uyumlu klasik Windows ASPX WebForms' },
  { id: 'dotnet-core', name: 'ASP.NET Core (.NET)', desc: 'Modern .NET web uygulaması / API şablonu' },
];

export const SitesView: React.FC<SitesViewProps> = ({
  config,
  sites,
  tunnel,
  onSyncAll,
  onTrustCA,
  onOpenExternal,
  onOpenPath,
  onStartTunnel,
  onStopTunnel,
  onCreateApp,
  onDeleteProject,
  t,
}) => {
  const [syncing, setSyncing] = useState(false);
  const [caMessage, setCaMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [frameworkFilter, setFrameworkFilter] = useState<string>('ALL');

  // .env editor state
  const [envSite, setEnvSite] = useState<VirtualHost | null>(null);
  const [envContent, setEnvContent] = useState('');
  const [envSaved, setEnvSaved] = useState(false);

  // Quick App modal state
  const [showNewModal, setShowNewModal] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [template, setTemplate] = useState<QuickAppRequest['template']>('blank');
  const [createDatabase, setCreateDatabase] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createResult, setCreateResult] = useState<{ projectPath: string; domain: string } | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  // Mobile QR modal state
  const [qrModal, setQrModal] = useState<{ name: string; url: string; dataUrl: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VirtualHost | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [ngrokToken, setNgrokToken] = useState('');
  const [tokenSavedMsg, setTokenSavedMsg] = useState<string | null>(null);

  const openMobileQr = async (site: VirtualHost) => {
    const ip = await window.localforge.network.getLanIp();
    const portSuffix = config.ports.http !== 80 ? `:${config.ports.http}` : '';
    const url = `http://${ip}${portSuffix}/${site.name}`;
    const dataUrl = await QRCode.toDataURL(url, { width: 220, margin: 2 });
    setQrModal({ name: site.name, url, dataUrl });
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onSyncAll(true);
    } finally {
      setSyncing(false);
    }
  };

  const handleTrustCA = async () => {
    try {
      await onTrustCA();
      setCaMessage('Root CA Windows güvenilir kök sertifikalarına eklendi.');
    } catch (err) {
      setCaMessage(`Hata: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const openEnvEditor = async (site: VirtualHost) => {
    const res = await window.localforge.vhosts.readEnv(site.rootPath);
    setEnvContent(res.content);
    setEnvSite(site);
    setEnvSaved(false);
  };

  const applyLocalForgeEnvDefaults = () => {
    if (!envSite) return;
    const protocol = envSite.sslEnabled && config.sslEnabled ? 'https' : 'http';
    const dbName = envSite.name.replace(/[^a-zA-Z0-9_]/g, '_');
    const replacements: Record<string, string> = {
      APP_URL: `${protocol}://${envSite.domain}`,
      DB_HOST: '127.0.0.1',
      DB_PORT: String(config.ports.mysql),
      DB_DATABASE: dbName,
      DB_USERNAME: 'root',
      DB_PASSWORD: '',
      MAIL_HOST: '127.0.0.1',
      MAIL_PORT: String(config.ports.mailpitSmtp),
    };
    let next = envContent;
    for (const [k, v] of Object.entries(replacements)) {
      const regex = new RegExp(`^${k}=.*$`, 'm');
      if (regex.test(next)) next = next.replace(regex, `${k}=${v}`);
      else next += `\n${k}=${v}`;
    }
    setEnvContent(next.trim() + '\n');
  };

  const saveEnv = async () => {
    if (!envSite) return;
    await window.localforge.vhosts.writeEnv(envSite.rootPath, envContent);
    setEnvSaved(true);
    setTimeout(() => setEnvSaved(false), 2000);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) return;
    setCreating(true);
    setCreateError(null);
    setCreateResult(null);
    try {
      const res = await onCreateApp({ projectName, template, createDatabase });
      setCreateResult(res);
      setProjectName('');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : String(err));
    } finally {
      setCreating(false);
    }
  };

  const frameworks = Array.from(new Set(sites.map((s) => s.framework))).sort();
  const filteredSites = sites.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.domain.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFw = frameworkFilter === 'ALL' || s.framework === frameworkFilter;
    return matchesSearch && matchesFw;
  });

  return (
    <div className="flex h-full flex-col gap-5">
      {/* Unified Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">{t.title}</h2>
          <p className="text-xs text-slate-400">
            <span className="font-mono text-slate-300">{config.wwwRoot}</span> {t.subtitle}{' '}
            <span className="text-sky-400">*{config.domainSuffix}</span> {t.mappedTo}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setCreateResult(null);
              setCreateError(null);
              setShowNewModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            {t.newProject}
          </button>
          <button
            onClick={handleTrustCA}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            {t.sslRootCa}
          </button>
          <button
            disabled={syncing}
            onClick={handleSync}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {t.syncHosts}
          </button>
        </div>
      </div>

      {/* Search & Framework Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2.5">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            onClick={() => setFrameworkFilter('ALL')}
            className={`rounded-lg px-2.5 py-1 font-medium transition ${
              frameworkFilter === 'ALL'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {t.allFrameworks} ({sites.length})
          </button>
          {frameworks.map((fw) => (
            <button
              key={fw}
              onClick={() => setFrameworkFilter(fw)}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                frameworkFilter === fw
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {fw}
            </button>
          ))}
        </div>
      </div>

      {caMessage && (
        <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
          {caMessage}
        </div>
      )}

      {tunnel.status !== 'stopped' && (
        <div className="space-y-2.5 rounded-xl border border-violet-500/40 bg-violet-500/10 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-violet-300">
              <Share2 className="h-4 w-4 shrink-0 text-violet-400" />
              <span>
                Ngrok Tünel ({tunnel.domain}):{' '}
                {tunnel.publicUrl ? (
                  <button
                    onClick={() => onOpenExternal(tunnel.publicUrl!)}
                    className="font-mono font-semibold underline"
                  >
                    {tunnel.publicUrl}
                  </button>
                ) : (
                  tunnel.error || 'Başlatılıyor...'
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {tunnel.publicUrl && (
                <button
                  onClick={() => copyUrl(tunnel.publicUrl!)}
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1 text-white hover:bg-violet-500"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Kopyalandı' : 'Kopyala'}
                </button>
              )}
              <button
                onClick={onStopTunnel}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-white hover:bg-rose-500"
              >
                <Square className="h-3 w-3 fill-current" />
                Tüneli Kapat
              </button>
            </div>
          </div>
          {tunnel.status === 'error' && (
            <div className="space-y-2 border-t border-violet-500/20 pt-2.5">
              <div className="rounded-lg border border-slate-700/70 bg-slate-950/60 p-2.5 text-[11px] text-slate-300">
                <strong className="text-slate-100">Ngrok Nasıl Kullanılır? (Tek Seferlik):</strong>{' '}
                1){' '}
                <button
                  type="button"
                  onClick={() => onOpenExternal('https://dashboard.ngrok.com/get-started/your-authtoken')}
                  className="font-semibold text-sky-400 underline"
                >
                  dashboard.ngrok.com
                </button>{' '}
                üzerinden ücretsiz giriş yapıp <strong>Authtoken</strong> kodunuzu kopyalayın. · 2)
                Aşağıya yapıştırıp <strong>Token Kaydet</strong>&apos;e basın. · 3) Tekrar{' '}
                <strong>Paylaş</strong> butonuna tıklayın; oluşan HTTPS linki ile sitenizi
                dünyayla paylaşabilirsiniz.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={ngrokToken}
                  onChange={(e) => setNgrokToken(e.target.value)}
                  placeholder="Ngrok Authtoken yapıştırın..."
                  className="min-w-[240px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  disabled={!ngrokToken.trim()}
                  onClick={async () => {
                    await window.localforge.tunnel.setAuthtoken(ngrokToken);
                    setNgrokToken('');
                    setTokenSavedMsg('Authtoken kaydedildi! Tekrar paylaş butonuna basın.');
                  }}
                  className="rounded-lg bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-500 disabled:opacity-40"
                >
                  Token Kaydet
                </button>
                {tokenSavedMsg && <span className="text-emerald-400">{tokenSavedMsg}</span>}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sites Table filling remaining 100vh */}
      <div className="flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-900/50">
        {filteredSites.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-10 text-center text-sm text-slate-400">
            <Globe className="mb-2 h-8 w-8 text-slate-600" />
            {t.empty}
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-slate-800 bg-slate-950/90 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">{t.colProject}</th>
                <th className="px-4 py-3">{t.colFramework}</th>
                <th className="px-4 py-3">{t.colDocRoot}</th>
                <th className="px-4 py-3">{t.colStatus}</th>
                <th className="px-4 py-3 text-right">{t.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredSites.map((site) => {
                const protocol = site.sslEnabled && config.sslEnabled ? 'https' : 'http';
                const portSuffix =
                  protocol === 'http' && config.ports.http !== 80
                    ? `:${config.ports.http}`
                    : protocol === 'https' && config.ports.https !== 443
                    ? `:${config.ports.https}`
                    : '';
                const url = `${protocol}://${site.domain}${portSuffix}`;

                return (
                  <tr key={site.name} className="transition hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-100">{site.name}</div>
                      <button
                        onClick={() => onOpenExternal(url)}
                        className="font-mono text-sky-400 hover:underline"
                      >
                        {url}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-slate-300">
                        {site.framework}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 font-mono text-slate-400" title={site.documentRoot}>
                      {site.documentRoot}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            site.inHosts
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {site.inHosts ? 'hosts ✓' : 'hosts yok'}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            site.sslEnabled
                              ? 'bg-sky-500/15 text-sky-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {site.sslEnabled ? 'SSL ✓' : 'HTTP'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onOpenExternal(url)}
                          className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                          title="Tarayıcıda Aç"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onOpenPath(site.rootPath)}
                          className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                          title="Klasörü Aç"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => openEnvEditor(site)}
                          className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                          title=".env Düzenle"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => void openMobileQr(site)}
                          className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                          title="Mobil Test QR Kodu"
                        >
                          <QrCode className="h-3.5 w-3.5 text-sky-400" />
                        </button>
                        <button
                          onClick={() => onStartTunnel(config.ports.http, site.domain)}
                          className="rounded-lg border border-violet-500/40 bg-violet-500/10 p-1.5 text-violet-300 hover:bg-violet-500/20"
                          title="Ngrok ile Paylaş"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(site);
                          }}
                          className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                          title="Projeyi Sil"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* .env Editor Modal */}
      {envSite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  .env Düzenleyici — {envSite.name}
                </h3>
                <p className="font-mono text-[11px] text-slate-400">{envSite.rootPath}\.env</p>
              </div>
              <button
                onClick={() => setEnvSite(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={14}
              value={envContent}
              onChange={(e) => setEnvContent(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={applyLocalForgeEnvDefaults}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-300 hover:bg-violet-500/20"
              >
                <Wand2 className="h-3.5 w-3.5" />
                LamasCanyon Ayarlarını Uygula (DB &amp; Mailpit)
              </button>
              <div className="flex items-center gap-2">
                {envSaved && <span className="text-xs text-emerald-400">Kaydedildi ✓</span>}
                <button
                  type="button"
                  onClick={saveEnv}
                  className="rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  Kaydet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick App Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-sky-500/15 p-2 text-sky-400">
                  <Rocket className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">Yeni Proje Oluştur (Quick App)</h3>
                  <p className="text-xs text-slate-400">
                    Şablonu kurar, veritabanını açar ve sanal konak ayarlar.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowNewModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Proje Adı</label>
                <input
                  type="text"
                  required
                  placeholder="ornek-proje"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-slate-300">Şablon Seçimi</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {TEMPLATES.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setTemplate(t.id)}
                      className={`rounded-xl border p-3 text-left transition ${
                        template === t.id
                          ? 'border-sky-500 bg-sky-500/10'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-100">{t.name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{t.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={createDatabase}
                  onChange={(e) => setCreateDatabase(e.target.checked)}
                  className="h-4 w-4 accent-sky-500"
                />
                MySQL çalışıyorsa aynı isimle otomatik veritabanı oluştur
              </label>

              {createError && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {createError}
                </div>
              )}

              {createResult && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>Proje oluşturuldu: {createResult.projectPath}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenExternal(`http://${createResult.domain}`)}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-500"
                  >
                    {createResult.domain} Aç
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={creating || !projectName.trim()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
              >
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Oluşturuluyor...
                  </>
                ) : (
                  <>
                    <Rocket className="h-4 w-4" />
                    Projeyi Oluştur
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mobile QR Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <QrCode className="h-4 w-4 text-sky-400" />
                Mobil Test — {qrModal.name}
              </div>
              <button
                onClick={() => setQrModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mx-auto my-3 inline-block rounded-xl bg-white p-2">
              <img src={qrModal.dataUrl} alt="QR Code" className="h-48 w-48" />
            </div>
            <p className="mt-2 font-mono text-xs text-sky-400">{qrModal.url}</p>
            <p className="mt-1 text-[11px] text-slate-400">
              Telefonunuzla aynı Wi-Fi ağındayken kamerayı okutarak test edebilirsiniz.
            </p>
          </div>
        </div>
      )}

      {/* Delete Project Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-rose-500/40 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-semibold text-rose-300">
                <AlertTriangle className="h-5 w-5 text-rose-400" />
                Projeyi Kalıcı Olarak Sil
              </div>
              <button
                onClick={() => !deleting && setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-slate-200">
              <span className="font-semibold text-white">{deleteTarget.name}</span> ({deleteTarget.domain}) projesini silmek üzeresiniz.
            </p>
            <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 space-y-1">
              <p>• Çalışan tüm sunucu servisleri durdurulacaktır.</p>
              <p>• <span className="font-mono">{deleteTarget.rootPath}</span> klasöründeki tüm proje dosyaları silinecektir.</p>
              <p>• Projeye ait veritabanı (<span className="font-mono">{deleteTarget.name.replace(/[^a-zA-Z0-9_]/g, '_')}</span>) silinecektir.</p>
              <p>• Sanal sunucu (vhost) ve hosts kayıtları temizlenecektir.</p>
            </div>
            {deleteError && (
              <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                {deleteError}
              </div>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
              >
                İptal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  setDeleteError(null);
                  try {
                    await onDeleteProject(deleteTarget.name);
                    setDeleteTarget(null);
                  } catch (err) {
                    setDeleteError(err instanceof Error ? err.message : String(err));
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                {deleting ? 'Siliniyor...' : 'Evet, Projeyi ve Verileri Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
