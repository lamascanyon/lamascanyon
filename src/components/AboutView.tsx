import React, { useState } from 'react';
import { Globe, Mail, MapPin, Heart, Code2, Sparkles, GitBranch, History, Compass, MessageSquarePlus, X, Coffee, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import type { Lang, Translations } from '../i18n';
import { L, XS } from '../i18nExtra';

interface AboutViewProps {
  appVersion: string;
  onOpenExternal: (url: string) => void;
  onOpenTour: () => void;
  t: Translations['about'];
  lang: Lang;
}

export const AboutView: React.FC<AboutViewProps> = ({
  appVersion,
  onOpenExternal,
  onOpenTour,
  t,
  lang,
}) => {
  const [showFeedback, setShowFeedback] = useState(false);
  const [fbType, setFbType] = useState<'bug' | 'feature' | 'other'>('bug');
  const [fbSubject, setFbSubject] = useState('');
  const [fbBody, setFbBody] = useState('');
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
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => onOpenExternal('https://lamascanyon.github.io/lamascanyon/docs/')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
            {L(lang, XS.docsLabel)}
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
      </div>

      {/* Stack Highlights Strip */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
            <Layers className="h-3.5 w-3.5" />
            {L(lang, XS.webDbStack)}
          </div>
          <div className="mt-1.5 font-mono text-[11px] text-slate-300">
            Apache · Nginx · PHP · MySQL · PostgreSQL · MongoDB
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            {L(lang, XS.devToolsLabel)}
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

      {/* 2-Column Balanced Summary: Developer + Ecosystem | Scrollable Changelog */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Sparkles className="h-4 w-4 text-amber-400" />
                {t.developerTitle}
              </div>
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                MIT · Open Source
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-sky-500/40 bg-gradient-to-br from-sky-500/20 to-amber-400/20 text-base font-extrabold text-amber-300">
                UA
              </div>
              <div>
                <div className="text-base font-bold text-slate-100">Uğur ARIKAN</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-sky-400" />
                  {L(lang, XS.turkeyLabel)}
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-400">
              {lang === 'tr'
                ? 'Akdeniz kıyısından hızlı, gereksiz yüklerden arındırılmış ve %100 ücretsiz açık kaynak Windows geliştirici araçları üretir. Arhan için ❤️ ile geliştirildi.'
                : 'Crafting fast, zero-bloat, 100% free & open-source Windows developer tools from the Mediterranean coast. Crafted with ❤️ for Arhan.'}
            </p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                onClick={() => onOpenExternal('https://github.com/lamascanyon')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
              >
                <GitBranch className="h-3.5 w-3.5 text-sky-400" />
                github.com/lamascanyon
              </button>
              <button
                onClick={() => onOpenExternal('https://github.com/lamascanyon/lamascanyon')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
              >
                <Code2 className="h-3.5 w-3.5 text-emerald-400" />
                {t.githubBtn}
              </button>
              <button
                onClick={() => onOpenExternal('https://www.ugurarikan.com.tr')}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-500"
              >
                <Globe className="h-3.5 w-3.5" />
                www.ugurarikan.com.tr
              </button>
              <button
                onClick={() => onOpenExternal('mailto:mektup@ugurarikan.com.tr')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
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

          {/* Sister Project Ecosystem Card */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
                <Layers className="h-3.5 w-3.5" />
                LamasReplica · {lang === 'tr' ? 'Kardeş Proje' : 'Sister Project'}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {lang === 'tr'
                  ? '60–144 FPS Yerel Windows DWM Pencere Replikası (Koyu/Açık Tema, Profiller & Çeviri Stüdyosu)'
                  : '60–144 FPS Native Windows DWM Window Replica (Themes, Saved Profiles & Translation Studio)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenExternal('https://github.com/lamascanyon/lamasreplica')}
              className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25"
            >
              GitHub →
            </button>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <History className="h-4 w-4 text-sky-400" />
              v{appVersion} {t.changelogTitle}
            </div>
            <span className="font-mono text-[10px] text-slate-500">{t.changelogItems.length} {lang === 'tr' ? 'madde' : 'items'}</span>
          </div>
          <ul className="max-h-[385px] space-y-2 overflow-y-auto pr-2 text-xs text-slate-300">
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
