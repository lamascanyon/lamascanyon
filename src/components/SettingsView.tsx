import React, { useState } from 'react';
import { FolderOpen, Save } from 'lucide-react';
import type { AppConfig } from '../../shared/types';
import { AboutView } from './AboutView';

interface SettingsViewProps {
  config: AppConfig;
  onSave: (patch: Partial<AppConfig>) => Promise<void>;
  onOpenExternal: (url: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  config,
  onSave,
  onOpenExternal,
}) => {
  const [subTab, setSubTab] = useState<'general' | 'services' | 'about'>('general');
  const [form, setForm] = useState<AppConfig>(config);
  const [saved, setSaved] = useState(false);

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
          <h2 className="text-base font-semibold text-slate-100">Ayarlar &amp; Hakkında</h2>
          <p className="text-xs text-slate-400">
            Genel tercihler, aktif servisler, portlar ve geliştirici bilgileri.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs">
          <button
            type="button"
            onClick={() => setSubTab('general')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              subTab === 'general' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Genel
          </button>
          <button
            type="button"
            onClick={() => setSubTab('services')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              subTab === 'services' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Servisler &amp; Portlar
          </button>
          <button
            type="button"
            onClick={() => setSubTab('about')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              subTab === 'about' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Hakkında
          </button>
        </div>
      </div>

      {subTab === 'about' ? (
        <div className="flex-1 overflow-y-auto pr-1">
          <AboutView onOpenExternal={onOpenExternal} />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col justify-between gap-5 overflow-y-auto pr-1">
          {subTab === 'general' ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <h3 className="text-sm font-semibold text-slate-100">Başlangıç &amp; Sanal Konak</h3>
                <div className="space-y-3 text-xs text-slate-300">
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.runAtStartup}
                      onChange={(e) => setForm({ ...form, runAtStartup: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    Windows açılışında LamasCanyon&apos;u otomatik başlat
                  </label>
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.startMinimized}
                      onChange={(e) => setForm({ ...form, startMinimized: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    Sistem tepsisinde küçültülmüş başlat
                  </label>
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.autoStartServices}
                      onChange={(e) => setForm({ ...form, autoStartServices: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    Uygulama açılışında servisleri otomatik başlat
                  </label>
                  <label className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.minimizeToTray}
                      onChange={(e) => setForm({ ...form, minimizeToTray: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    Kapatınca Sistem Tepsisine (Tray) küçült
                  </label>
                  <label className="flex items-center gap-2.5 pt-2">
                    <input
                      type="checkbox"
                      checked={form.autoVhost}
                      onChange={(e) => setForm({ ...form, autoVhost: e.target.checked })}
                      className="h-4 w-4 accent-sky-500"
                    />
                    Otomatik Virtual Host oluştur (*.test)
                  </label>
                  <div className="pt-1">
                    <label className="mb-1 block text-slate-400">Domain Uzantısı</label>
                    <input
                      value={form.domainSuffix}
                      onChange={(e) => setForm({ ...form, domainSuffix: e.target.value })}
                      className="w-48 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <h3 className="text-sm font-semibold text-slate-100">Dizinler (Taşınabilir Yapı)</h3>
                {(
                  [
                    ['binRoot', 'Binaries Klasörü (bin/)'],
                    ['wwwRoot', 'Document Root (www/)'],
                    ['dataRoot', 'Veri Klasörü (data/)'],
                    ['etcRoot', 'Ayar & Log Klasörü (etc/)'],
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
                        Seç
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
                  &quot;Tümünü Başlat&quot; İle Çalışacak Servisler
                </h3>
                <div className="space-y-3 text-xs text-slate-300">
                  {(
                    [
                      ['mysql', 'MySQL / MariaDB'],
                      ['redis', 'Redis'],
                      ['memcached', 'Memcached'],
                      ['mailpit', 'Mailpit (E-posta Yakalayıcı)'],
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
                    Yerel SSL (HTTPS) Etkin
                  </label>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                <h3 className="text-sm font-semibold text-slate-100">Servis Portları</h3>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ['http', 'HTTP Port'],
                      ['https', 'HTTPS (SSL)'],
                      ['phpCgi', 'PHP FastCGI'],
                      ['mysql', 'MySQL'],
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
              {saved ? 'Ayarlar kaydedildi ve ikili dosyalar tarandı ✓' : ''}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
            >
              <Save className="h-3.5 w-3.5" />
              Ayarları Kaydet
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
