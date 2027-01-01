import React, { useEffect, useState } from 'react';
import {
  Server,
  Globe,
  Package,
  RefreshCw,
  X,
  ArrowRight,
  ArrowLeft,
  Languages,
  Download,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { LANGUAGE_LABELS, type Lang, type Translations } from '../i18n';

interface OnboardingTourModalProps {
  t: Translations['tour'];
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onStackInstalled?: () => Promise<void>;
  onClose: () => void;
}

const STEP_ICONS = [
  <Languages key="lng" className="h-8 w-8 text-amber-400" />,
  <Server key="srv" className="h-8 w-8 text-sky-400" />,
  <Globe key="glb" className="h-8 w-8 text-emerald-400" />,
  <Package key="pkg" className="h-8 w-8 text-amber-400" />,
  <RefreshCw key="upd" className="h-8 w-8 text-cyan-400" />,
];

export const OnboardingTourModal: React.FC<OnboardingTourModalProps> = ({
  t,
  lang,
  onChangeLang,
  onStackInstalled,
  onClose,
}) => {
  const [step, setStep] = useState(0);
  const [installingStack, setInstallingStack] = useState(false);
  const [stackProgress, setStackProgress] = useState<{ step: string; percent: number } | null>(null);
  const [stackError, setStackError] = useState<string | null>(null);
  const [stackDone, setStackDone] = useState(false);
  const totalSteps = 2 + t.steps.length;

  useEffect(() => {
    void window.localforge.packages.isDefaultStackInstalled().then((ok) => {
      if (ok) setStackDone(true);
    });
    return window.localforge.packages.onStackProgress((info) => {
      setStackProgress(info);
    });
  }, []);

  const handleInstallStack = async () => {
    setInstallingStack(true);
    setStackError(null);
    try {
      await window.localforge.packages.installDefaultStack();
      setStackDone(true);
      if (onStackInstalled) await onStackInstalled();
    } catch (err) {
      setStackError(err instanceof Error ? err.message : String(err));
    } finally {
      setInstallingStack(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="./logo.png" alt="LamasCanyon" className="h-7 w-7 rounded-lg" />
            <span className="text-xs font-bold tracking-wide text-slate-300">
              LamasCanyon · {step + 1} / {totalSteps}
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            title={t.skip}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 0 ? (
          <div className="my-6 space-y-4">
            <div className="flex flex-col items-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950">
                {STEP_ICONS[0]}
              </div>
              <h3 className="text-base font-bold text-slate-100">
                {lang === 'tr' ? 'Dil Seçimi / Choose Language' : 'Choose Your Language'}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {lang === 'tr'
                  ? 'Tüm çalışma dizinleri standart olarak C:\\LamasCanyon altında hazırlanır.'
                  : 'All workspace folders are standardized under C:\\LamasCanyon.'}
              </p>
            </div>

            <div>
              <select
                value={lang}
                onChange={(e) => onChangeLang(e.target.value as Lang)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-slate-100 outline-none focus:border-sky-500"
              >
                {(Object.keys(LANGUAGE_LABELS) as Lang[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : step === 1 ? (
          <div className="my-5 space-y-4">
            <div className="flex flex-col items-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950">
                <Package className="h-8 w-8 text-emerald-400" />
              </div>
              <h3 className="text-base font-bold text-slate-100">
                {lang === 'tr' ? 'Yerleşik Servisleri Kur' : 'Install Built-in Services'}
              </h3>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-300">
                {lang === 'tr'
                  ? 'Hemen çalışmaya başlamak için PHP (NTS), Nginx, MySQL 8.4, Composer, Mailpit ve phpMyAdmin 6 paketlerini C:\\LamasCanyon\\bin altına tek tıkla kurabilirsiniz.'
                  : 'Install PHP (NTS), Nginx, MySQL 8.4, Composer, Mailpit, and phpMyAdmin 6 into C:\\LamasCanyon\\bin in one click.'}
              </p>
            </div>

            {stackProgress && (
              <div className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs">
                <div className="flex items-center justify-between text-slate-200">
                  <span>{stackProgress.step}</span>
                  <span className="font-mono font-semibold text-sky-400">%{stackProgress.percent}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-sky-500 transition-all"
                    style={{ width: `${stackProgress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {stackError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                {stackError}
              </div>
            )}

            {stackDone ? (
              <div className="flex items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {lang === 'tr' ? 'Yerleşik servisler başarıyla kuruldu!' : 'Built-in services installed successfully!'}
              </div>
            ) : (
              <button
                type="button"
                disabled={installingStack}
                onClick={() => void handleInstallStack()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {installingStack ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                {installingStack
                  ? lang === 'tr'
                    ? 'Servisler İndiriliyor ve Kuruluyor...'
                    : 'Downloading & Installing Services...'
                  : lang === 'tr'
                  ? 'Yerleşik Servisleri Kur'
                  : 'Install Built-in Services'}
              </button>
            )}
          </div>
        ) : (
          <div className="my-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950">
              {STEP_ICONS[step - 1]}
            </div>
            <h3 className="text-lg font-bold text-slate-100">{t.steps[step - 2].title}</h3>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300">
              {t.steps[step - 2].desc}
            </p>
          </div>
        )}

        <div className="mb-5 flex justify-center gap-1.5">
          {Array.from({ length: totalSteps }).map((_, idx) => (
            <button
              key={idx}
              onClick={() => setStep(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === step ? 'w-6 bg-sky-500' : 'w-2 bg-slate-700'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <button
            onClick={onClose}
            className="text-xs font-medium text-slate-400 hover:text-slate-200"
          >
            {t.skip}
          </button>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t.prev}
              </button>
            )}
            {step < totalSteps - 1 ? (
              <button
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
              >
                {t.next}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                {t.finish}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
