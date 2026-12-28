import React, { useState } from 'react';
import { Globe, Mail, MapPin, Heart, Code2, Sparkles, RefreshCw, Download, GitBranch, History, Compass, MessageSquarePlus, X, Coffee, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import type { UpdateCheckResult } from '../../shared/types';
import type { Translations } from '../i18n';

interface AboutViewProps {
  appVersion: string;
  onOpenExternal: (url: string) => void;
  onOpenTour: () => void;
  initialUpdateResult?: UpdateCheckResult | null;
  updateProgress?: number | null;
  t: Translations['about'];
}

export const AboutView: React.FC<AboutViewProps> = ({
  appVersion,
  onOpenExternal,
  onOpenTour,
  initialUpdateResult = null,
  updateProgress = null,
  t,
}) => {
  const [checking, setChecking] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(initialUpdateResult);
  const [installing, setInstalling] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [fbType, setFbType] = useState<'bug' | 'feature' | 'other'>('bug');
  const [fbSubject, setFbSubject] = useState('');
  const [fbBody, setFbBody] = useState('');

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
    <div className="space-y-4">
      {/* Modern Split Hero Card */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-col items-center gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col items-center gap-4 text-center md:flex-row md:text-left">
            <img
              src="./logo.png"
              alt="LamasCanyon"
              className="h-20 w-20 shrink-0 rounded-2xl border border-slate-700/80 shadow-lg"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <h1 className="lamas-sidebar-brand text-2xl font-extrabold tracking-tight">
                  LamasCanyon
                </h1>
                <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-400">
                  v{appVersion}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <Heart className="h-3 w-3" />
                  {t.freeBadge}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-300">{t.tagline}</p>
              <p className="max-w-2xl text-xs leading-relaxed text-slate-400">{t.story}</p>
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={checking}
              onClick={handleCheckUpdates}
              className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              {checking ? t.checking : t.checkUpdates}
            </button>
            <button
              type="button"
              onClick={() => onOpenExternal('https://lamascanyon.github.io/lamascanyon/docs/')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
              Dokümantasyon
            </button>
            <button
              type="button"
              onClick={onOpenTour}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <Compass className="h-3.5 w-3.5 text-amber-400" />
              {t.showTour}
            </button>
            <button
              type="button"
              onClick={() => setShowFeedback(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-sky-400" />
              {t.feedbackBtn}
            </button>
          </div>

          {updateResult && (
            <div className="text-xs">
              {updateResult.hasUpdate ? (
                updateProgress !== null ? (
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-36 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-amber-500 transition-all"
                        style={{ width: `${updateProgress}%` }}
                      />
                    </div>
                    <span className="font-mono font-semibold text-amber-400">
                      {t.downloading} %{updateProgress}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={installing}
                    onClick={handleInstallUpdate}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {installing ? `${t.downloading}...` : `v${updateResult.latestVersion}`}
                  </button>
                )
              ) : (
                <span className="font-medium text-emerald-400">
                  {updateResult.error
                    ? updateResult.error
                    : `${t.upToDate} (v${updateResult.currentVersion}) ✓`}
                </span>
              )}
              {installError && <div className="mt-1 text-rose-400">{installError}</div>}
            </div>
          )}
        </div>
      </div>

      {/* Stack Highlights Strip */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
            <Layers className="h-3.5 w-3.5" />
            Web &amp; Veritabanı Yığını
          </div>
          <div className="mt-1.5 font-mono text-[11px] text-slate-300">
            Apache · Nginx · PHP · MySQL · PostgreSQL · MongoDB
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            Geliştirici Araçları
          </div>
          <div className="mt-1.5 font-mono text-[11px] text-slate-300">
            Redis · Memcached · Mailpit · Ngrok · Auto SSL · QR
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <Code2 className="h-3.5 w-3.5" />
            {t.stackTitle}
          </div>
          <div className="mt-1.5 font-mono text-[11px] text-slate-300">
            Electron · React 19 · TypeScript · Tailwind v4
          </div>
        </div>
      </div>

      {/* 2-Column Clean Summary: Developer + Changelog & License */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Sparkles className="h-4 w-4 text-amber-400" />
              {t.developerTitle}
            </div>
            <div className="text-base font-bold text-slate-100">Uğur ARIKAN</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-sky-400" />
              Erdemli, Mersin — Türkiye
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onOpenExternal('https://github.com/lamascanyon/lamascanyon')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <GitBranch className="h-3.5 w-3.5" />
              {t.githubBtn}
            </button>
            <button
              onClick={() => onOpenExternal('https://www.ugurarikan.com.tr')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
            >
              <Globe className="h-3.5 w-3.5" />
              www.ugurarikan.com.tr
            </button>
            <button
              onClick={() => onOpenExternal('mailto:mektup@ugurarikan.com.tr')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Mail className="h-3.5 w-3.5 text-amber-400" />
              mektup@ugurarikan.com.tr
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
            <p className="flex-1 text-[11px] text-slate-400">{t.supportDesc}</p>
            <button
              type="button"
              onClick={() => onOpenExternal('https://buymeacoffee.com/ugurarkn')}
              style={{ backgroundColor: '#FFDD00', color: '#000000' }}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-black px-3.5 py-2 text-xs font-bold shadow-sm transition hover:opacity-90"
            >
              <Coffee className="h-4 w-4" />
              {t.supportBtn}
            </button>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <History className="h-4 w-4 text-sky-400" />
            v{appVersion} {t.changelogTitle}
          </div>
          <ul className="space-y-2 text-xs text-slate-300">
            {t.changelogItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 border-t border-slate-800 pt-2.5 text-[11px] text-slate-400">
            <Code2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span>{t.licenseDesc}</span>
          </div>
        </div>
      </div>

      {showFeedback && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <MessageSquarePlus className="h-4 w-4 text-sky-400" />
                {t.feedbackTitle}
              </div>
              <button
                onClick={() => setShowFeedback(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex gap-2">
                {(
                  [
                    ['bug', t.feedbackTypeBug],
                    ['feature', t.feedbackTypeFeature],
                    ['other', t.feedbackTypeOther],
                  ] as const
                ).map(([typeKey, label]) => (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => setFbType(typeKey)}
                    className={`rounded-lg px-3 py-1.5 font-medium transition ${
                      fbType === typeKey
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={fbSubject}
                onChange={(e) => setFbSubject(e.target.value)}
                placeholder={t.feedbackSubjectPlaceholder}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
              />
              <textarea
                rows={5}
                value={fbBody}
                onChange={(e) => setFbBody(e.target.value)}
                placeholder={t.feedbackBodyPlaceholder}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-slate-100 outline-none focus:border-sky-500"
              />
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const tag = fbType === 'bug' ? '[Bug]' : fbType === 'feature' ? '[Feature]' : '[Feedback]';
                    const title = encodeURIComponent(`${tag} ${fbSubject || 'LamasCanyon'}`);
                    const body = encodeURIComponent(`${fbBody}\n\n---\nVersion: v${appVersion}\nOS: Windows`);
                    onOpenExternal(`https://github.com/lamascanyon/lamascanyon/issues/new?title=${title}&body=${body}`);
                    setShowFeedback(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 font-semibold text-white hover:bg-sky-500"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  {t.sendGithub}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const subject = encodeURIComponent(`[LamasCanyon v${appVersion}] ${fbSubject}`);
                    const body = encodeURIComponent(fbBody);
                    onOpenExternal(`mailto:mektup@ugurarikan.com.tr?subject=${subject}&body=${body}`);
                    setShowFeedback(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Mail className="h-3.5 w-3.5 text-amber-400" />
                  {t.sendEmail}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
