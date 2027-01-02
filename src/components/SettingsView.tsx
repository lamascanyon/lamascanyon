import React, { useEffect, useState } from 'react';
import { FolderOpen, Save, FileCode2, RotateCcw, AlertTriangle } from 'lucide-react';
import type { AppConfig } from '../../shared/types';
import type { Lang, Translations } from '../i18n';
import { LANGUAGE_LABELS } from '../i18n';
import { L, XS } from '../i18nExtra';
import { countMissingKeys, type CustomLangItem } from '../customI18n';

interface SettingsViewProps {
  config: AppConfig;
  onSave: (patch: Partial<AppConfig>) => Promise<void>;
  onResetAll: () => Promise<void>;
  t: Translations['settings'];
  lang: Lang;
  activeLangCode?: string;
  customLangs?: CustomLangItem[];
  onSelectLang?: (code: string) => void;
  onOpenTranslator?: (item: CustomLangItem | null) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  config,
  onSave,
  onResetAll,
  t,
  lang,
  activeLangCode = lang,
  customLangs = [],
  onSelectLang,
  onOpenTranslator,
}) => {
  const [subTab, setSubTab] = useState<'general' | 'services' | 'configs'>('general');
  const [form, setForm] = useState<AppConfig>(config);
  const [saved, setSaved] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Config editor state
  const [configFiles, setConfigFiles] = useState<Array<{ label: string; path: string }>>([]);
  const [selectedConfigPath, setSelectedConfigPath] = useState('');
  const [configContent, setConfigContent] = useState('');
  const [configSaved, setConfigSaved] = useState(false);
  const [inUserPath, setInUserPath] = useState(false);
  const [pathBusy, setPathBusy] = useState(false);
  const [accent, setAccent] = useState<string>(() => localStorage.getItem('lamas-accent') || 'lemon');

  const applyAccent = (next: string) => {
    setAccent(next);
    localStorage.setItem('lamas-accent', next);
    if (next === 'lemon') delete document.documentElement.dataset.accent;
    else document.documentElement.dataset.accent = next;
  };

  useEffect(() => {
    void window.localforge.terminal.isInUserPath().then(setInUserPath).catch(() => {});
  }, []);

  useEffect(() => {
    if (subTab === 'configs') {
      void window.localforge.config.listConfigFiles().then(async (files) => {
        setConfigFiles(files);
        if (files.length > 0 && !selectedConfigPath) {
          setSelectedConfigPath(files[0].path);
          setConfigContent(await window.localforge.config.readTextFile(files[0].path));
        }
      });
    }
  }, [subTab]);

  const handleSelectConfig = async (filePath: string) => {
    setSelectedConfigPath(filePath);
    setConfigSaved(false);
    setConfigContent(await window.localforge.config.readTextFile(filePath));
  };

  const handleSaveConfigFile = async () => {
    if (!selectedConfigPath) return;
    await window.localforge.config.writeTextFile(selectedConfigPath, configContent);
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2500);
  };

  const pickDir = async (field: 'binRoot' | 'wwwRoot' | 'dataRoot' | 'etcRoot', label: string) => {
    const dir = await window.localforge.config.pickDirectory(label);
    if (dir) {
      setForm((prev) => ({ ...prev, [field]: dir }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="flex h-full flex-col gap-5">
      {/* Unified Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">{t.title}</h2>
          <p className="text-xs text-slate-400">{t.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs">
          <button
            type="button"
            onClick={() => setSubTab('general')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              subTab === 'general' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.tabGeneral}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('services')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              subTab === 'services' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.tabServices}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('configs')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              subTab === 'configs' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {L(lang, XS.cfgEditorTab)}
          </button>
        </div>
      </div>

      {subTab === 'configs' ? (
        <div className="flex min-h-0 flex-1 flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-sky-400" />
              <select
                value={selectedConfigPath}
                onChange={(e) => void handleSelectConfig(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 outline-none"
              >
                {configFiles.map((f) => (
                  <option key={f.path} value={f.path}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              {configSaved && <span className="text-xs text-emerald-400">Kaydedildi ✓</span>}
              <button
                type="button"
                onClick={() => void handleSaveConfigFile()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
              >
                <Save className="h-3.5 w-3.5" />
                {t.save}
              </button>
            </div>
          </div>
          <textarea
            value={configContent}
            onChange={(e) => setConfigContent(e.target.value)}
            className="min-h-0 flex-1 rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="flex flex-1 flex-col justify-between gap-5 overflow-y-auto pr-1">
          {subTab === 'general' ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <h3 className="text-sm font-semibold text-slate-100">{t.startupHeading}</h3>
                <div className="space-y-3 text-xs text-slate-300">
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.runAtStartup}
                      onChange={(e) => setForm({ ...form, runAtStartup: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    {t.runAtStartup}
                  </label>
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.startMinimized}
                      onChange={(e) => setForm({ ...form, startMinimized: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    {t.startMinimized}
                  </label>
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.autoStartServices}
                      onChange={(e) => setForm({ ...form, autoStartServices: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    {t.autoStartServices}
                  </label>
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.minimizeToTray}
                      onChange={(e) => setForm({ ...form, minimizeToTray: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    {t.minimizeToTray}
                  </label>
                  <label className="flex items-center gap-2.5 pt-2">
                    <input
                      type="checkbox"
                      checked={form.autoVhost}
                      onChange={(e) => setForm({ ...form, autoVhost: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    {t.autoVhost}
                  </label>
                  <div className="pt-1">
                    <label className="mb-1 block text-slate-400">{t.domainSuffix}</label>
                    <input
                      value={form.domainSuffix}
                      onChange={(e) => setForm({ ...form, domainSuffix: e.target.value })}
                      className="w-48 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="pt-2">
                    <label className="mb-1.5 block text-slate-400">{L(lang, XS.accentLabel)}</label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: 'lemon', label: L(lang, XS.accentLemon), dot: 'bg-amber-300' },
                        { id: 'sky', label: L(lang, XS.accentSky), dot: 'bg-sky-400' },
                        { id: 'emerald', label: L(lang, XS.accentEmerald), dot: 'bg-emerald-400' },
                        { id: 'violet', label: L(lang, XS.accentViolet), dot: 'bg-violet-400' },
                      ].map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => applyAccent(c.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                            accent === c.id
                              ? 'border-sky-500 bg-sky-500/15 text-white'
                              : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {onSelectLang && onOpenTranslator && (
                    <div className="border-t border-slate-800 pt-3">
                      <label className="mb-1.5 block text-slate-400">
                        {lang === 'tr' ? 'Dil & Kullanıcı Çevirileri' : 'Language & User Translations'}
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={activeLangCode}
                          onChange={(e) => onSelectLang(e.target.value)}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                        >
                          {(Object.keys(LANGUAGE_LABELS) as Lang[]).map((code) => (
                            <option key={code} value={code}>
                              {LANGUAGE_LABELS[code]}
                            </option>
                          ))}
                          {customLangs.map((cl) => {
                            const miss = countMissingKeys(cl.translations);
                            return (
                              <option key={cl.code} value={cl.code}>
                                {cl.name} ({cl.code}){miss > 0 ? ` [⚠ ${miss}]` : ''}
                              </option>
                            );
                          })}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const cur = customLangs.find((c) => c.code === activeLangCode) || null;
                            onOpenTranslator(cur);
                          }}
                          className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                        >
                          ➕ {lang === 'tr' ? 'Dil Ekle / Çevir' : 'Add / Translate'}
                        </button>
                      </div>
                      {(() => {
                        const cur = customLangs.find((c) => c.code === activeLangCode);
                        const miss = cur ? countMissingKeys(cur.translations) : 0;
                        if (miss <= 0) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => onOpenTranslator(cur || null)}
                            className="mt-2 text-left text-[11px] font-semibold text-amber-400 hover:underline"
                          >
                            {lang === 'tr'
                              ? `⚠ Bu sürümde ${miss} çevrilmemiş metin var — çevirmek için tıklayın`
                              : `⚠ ${miss} untranslated keys in this version — click to translate`}
                          </button>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <h3 className="text-sm font-semibold text-slate-100">{t.dirsHeading}</h3>
                {(
                  [
                    ['binRoot', 'Binaries (bin/)'],
                    ['wwwRoot', 'Document Root (www/)'],
                    ['dataRoot', 'Data (data/)'],
                    ['etcRoot', 'Config & Logs (etc/)'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-xs text-slate-400">{label}</label>
                    <div className="flex gap-2">
                      <input
                        value={form[key]}
                        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
                      />
                      <button
                        type="button"
                        onClick={() => pickDir(key, label)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        {t.pick}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <h3 className="text-sm font-semibold text-slate-100">
                  {t.enabledServicesHeading}
                </h3>
                <div className="space-y-3 text-xs text-slate-300">
                  {(
                    [
                      ['mysql', 'MySQL / MariaDB'],
                      ['postgresql', 'PostgreSQL'],
                      ['mongodb', 'MongoDB'],
                      ['redis', 'Redis'],
                      ['memcached', 'Memcached'],
                      ['mailpit', 'Mailpit (SMTP)'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={form.enabledServices[key]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            enabledServices: {
                              ...form.enabledServices,
                              [key]: e.target.checked,
                            },
                          })
                        }
                        className="h-4 w-4 accent-sky-500"
                      />
                      {label}
                    </label>
                  ))}
                  <label className="flex items-center gap-2.5 pt-2">
                    <input
                      type="checkbox"
                      checked={form.sslEnabled}
                      onChange={(e) => setForm({ ...form, sslEnabled: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    {t.sslEnabled}
                  </label>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <div>
                      <div className="text-xs font-semibold text-slate-200">
                        Windows PATH (VS Code &amp; Harici Terminal)
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {L(lang, XS.pathDesc)}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={pathBusy}
                      onClick={async () => {
                        setPathBusy(true);
                        try {
                          if (inUserPath) {
                            await window.localforge.terminal.removeFromUserPath();
                            setInUserPath(false);
                          } else {
                            await window.localforge.terminal.addToUserPath();
                            setInUserPath(true);
                          }
                        } finally {
                          setPathBusy(false);
                        }
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        inUserPath
                          ? 'border border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                          : 'bg-sky-600 text-white hover:bg-sky-500'
                      }`}
                    >
                      {inUserPath ? L(lang, XS.pathRemove) : L(lang, XS.pathAdd)}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <h3 className="text-sm font-semibold text-slate-100">{t.portsHeading}</h3>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ['http', 'HTTP Port'],
                      ['https', 'HTTPS (SSL)'],
                      ['phpCgi', 'PHP FastCGI'],
                      ['mysql', 'MySQL'],
                      ['postgresql', 'PostgreSQL'],
                      ['mongodb', 'MongoDB'],
                      ['redis', 'Redis'],
                      ['memcached', 'Memcached'],
                      ['mailpitSmtp', 'Mailpit SMTP'],
                      ['mailpitUi', 'Mailpit UI'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                      <input
                        type="number"
                        value={form.ports[key]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            ports: { ...form.ports, [key]: Number(e.target.value) || 0 },
                          })
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="text-xs text-emerald-400">
              {saved ? t.savedMsg : ''}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
            >
              <Save className="h-3.5 w-3.5" />
              {t.save}
            </button>
          </div>

          {/* Danger Zone: Factory Reset */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                <AlertTriangle className="h-4 w-4" />
                {L(lang, XS.resetTitle)}
              </h3>
              <p className="mt-1 text-[11px] text-slate-400">
                {L(lang, XS.resetDesc)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {L(lang, XS.resetBtn)}
            </button>
          </div>
        </form>
      )}

      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center gap-2.5 text-base font-bold text-rose-300">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{L(lang, XS.resetConfirmTitle)}</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              {L(lang, XS.resetConfirmLead)}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-400">
              <li>{L(lang, XS.resetBullet1)}</li>
              <li>{L(lang, XS.resetBullet2)}</li>
              <li>{L(lang, XS.resetBullet3)}</li>
              <li className="text-emerald-300">{L(lang, XS.resetBullet4)}</li>
            </ul>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setShowResetModal(false)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                {L(lang, XS.cancel)}
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={async () => {
                  setResetting(true);
                  try {
                    await onResetAll();
                    setShowResetModal(false);
                  } finally {
                    setResetting(false);
                  }
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {resetting ? L(lang, XS.resetting) : L(lang, XS.resetConfirmBtn)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
