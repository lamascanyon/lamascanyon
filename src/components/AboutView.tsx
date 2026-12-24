import React, { useState } from 'react';
import { Globe, Mail, MapPin, Heart, Code2, Sparkles, RefreshCw, Download, GitBranch, History } from 'lucide-react';
import type { UpdateCheckResult } from '../../shared/types';

interface AboutViewProps {
  onOpenExternal: (url: string) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ onOpenExternal }) => {
  const [checking, setChecking] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [installing, setInstalling] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);

  const handleCheckUpdates = async () => {
    setChecking(true);
    setInstallError(null);
    try {
      const res = await window.localforge.updates.check();
      setUpdateResult(res);
    } finally {
      setChecking(false);
    }
  };

  const handleInstallUpdate = async () => {
    if (!updateResult) return;
    if (!updateResult.downloadUrl) {
      onOpenExternal(updateResult.releaseUrl);
      return;
    }
    setInstalling(true);
    setInstallError(null);
    try {
      await window.localforge.updates.install(updateResult.downloadUrl);
    } catch (err) {
      setInstalling(false);
      setInstallError(err instanceof Error ? err.message : String(err));
    }
  };
  return (
    <div className="space-y-5">
      {/* Hero Card */}
      <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-7 text-center">
        <img
          src="./logo.png"
          alt="LamasCanyon"
          className="h-24 w-24 rounded-3xl shadow-xl shadow-cyan-500/20"
        />
        <div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="lamas-sidebar-brand text-2xl font-extrabold tracking-tight">
              LamasCanyon
            </h1>
            <span className="rounded-full border border-sky-600/40 bg-sky-600/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-400">
              v1.2.5
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-300">
            Akdeniz&apos;in İncisi Mersin &amp; Erdemli&apos;den İlham Alan Taşınabilir Localhost Stüdyosu
          </p>
        </div>

        <p className="max-w-xl text-xs leading-relaxed text-slate-400">
          Adını Erdemli&apos;nin doğal harikası <strong>Lamas Kanyonu</strong>, antik su kemerleri ve
          dünyaca ünlü coğrafi işaretli <strong>Lamas Limonu</strong>&apos;ndan alan LamasCanyon;
          Apache, Nginx, çoklu PHP, MySQL/MariaDB, Redis, Memcached ve Mailpit servislerini tek bir
          modern arayüzde birleştirir.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            disabled={checking}
            onClick={handleCheckUpdates}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Kontrol ediliyor...' : 'Güncellemeleri Kontrol Et'}
          </button>

          {updateResult && (
            <div className="text-xs">
              {updateResult.hasUpdate ? (
                <button
                  type="button"
                  disabled={installing}
                  onClick={handleInstallUpdate}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {installing ? 'İndiriliyor ve kuruluyor...' : `v${updateResult.latestVersion} Şimdi Güncelle`}
                </button>
              ) : (
                <span className="text-emerald-400">
                  {updateResult.error
                    ? updateResult.error
                    : `Sürümünüz güncel (v${updateResult.currentVersion}) ✓`}
                </span>
              )}
              {installError && <div className="mt-1 text-rose-400">{installError}</div>}
            </div>
          )}
        </div>
      </div>

      {/* Developer / Publisher Card */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Sparkles className="h-4 w-4 text-amber-400" />
          Geliştirici &amp; Yayımcı Hakkında
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-lg font-bold text-slate-100">Uğur ARIKAN</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-sky-400" />
              Erdemli, Mersin — Türkiye
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onOpenExternal('https://github.com/lamascanyon/lamascanyon')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <GitBranch className="h-3.5 w-3.5" />
              GitHub Sayfamız
            </button>
            <button
              onClick={() => onOpenExternal('https://www.ugurarikan.com.tr')}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-500"
            >
              <Globe className="h-3.5 w-3.5" />
              www.ugurarikan.com.tr
            </button>
            <button
              onClick={() => onOpenExternal('mailto:mektup@ugurarikan.com.tr')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <Mail className="h-3.5 w-3.5 text-amber-400" />
              mektup@ugurarikan.com.tr
            </button>
          </div>
        </div>
      </div>

      {/* Current Release Changelog */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
          <History className="h-4 w-4 text-sky-400" />
          v1.2.5 Sürüm Notları &amp; İyileştirmeler
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-xs text-slate-300">
          <li>
            <strong>Tepsi Başlangıç Bildirimi:</strong> Küçültülmüş başlatıldığında Windows bildirim
            merkezinde bilgilendirme gösterir; tıklayınca pencere açılır.
          </li>
          <li>
            <strong>Paralel Servis Tarama &amp; Hızlı Kapanış:</strong> Servis durum kontrolleri ve
            tümünü durdurma işlemleri paralel hale getirildi; çıkışta 4.5 sn güvenlik zaman aşımı ile
            takılma riski kaldırıldı.
          </li>
          <li>
            <strong>Dinamik Sistem Tepsisi Durumu:</strong> Tepsi simgesi üzerinde aktif servis sayısı
            canlı gösterilir.
          </li>
          <li>
            <strong>Güvenli Güncelleme İndirme:</strong> İndirme kesintilerinde yarım kalan geçici
            dosyalar otomatik temizlenir.
          </li>
        </ul>
      </div>

      {/* License & Stack */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs">
          <div className="mb-1.5 flex items-center gap-2 font-semibold text-slate-100">
            <Code2 className="h-4 w-4 text-sky-400" />
            Teknoloji Yığını
          </div>
          <p className="leading-relaxed text-slate-400">
            Electron, React 19, TypeScript, Vite ve Tailwind CSS v4 ile geliştirilmiştir. Açık kaynaklı
            ve taşınabilir mimariye sahiptir.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs">
          <div className="mb-1.5 flex items-center gap-2 font-semibold text-slate-100">
            <Heart className="h-4 w-4 text-rose-400" />
            Lisans &amp; Katkı
          </div>
          <p className="leading-relaxed text-slate-400">
            MIT Lisansı altında ücretsiz ve açık kaynak olarak yayınlanmıştır. Geliştirmeye katkıda
            bulunmak için GitHub üzerinden pull request gönderebilirsiniz.
          </p>
        </div>
      </div>
    </div>
  );
};
