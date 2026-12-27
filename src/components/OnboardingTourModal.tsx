import React, { useState } from 'react';
import {
  Server,
  Globe,
  Package,
  RefreshCw,
  X,
  ArrowRight,
  ArrowLeft,
  Languages,
  HardDrive,
  Usb,
} from 'lucide-react';
import { LANGUAGE_LABELS, type Lang, type Translations } from '../i18n';

interface OnboardingTourModalProps {
  t: Translations['tour'];
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onSelectPortable: (customDir?: string) => Promise<void>;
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
  onSelectPortable,
  onClose,
}) => {
  const [step, setStep] = useState(0);
  const [installMode, setInstallMode] = useState<'standard' | 'portable'>('standard');
  const [portableDir, setPortableDir] = useState<string>('');
  const [applying, setApplying] = useState(false);

  const totalSteps = 1 + t.steps.length; // Step 0 = Language & Mode, Steps 1..4 = Guided Tour

  const handleFinish = async () => {
    if (installMode === 'portable') {
      setApplying(true);
      try {
        await onSelectPortable(portableDir || undefined);
      } finally {
        setApplying(false);
      }
    }
    onClose();
  };

  const pickPortableDir = async () => {
    const dir = await window.localforge.config.pickDirectory('Portable Folder');
    if (dir) setPortableDir(dir);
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
          <div className="my-5 space-y-4">
            <div className="flex flex-col items-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950">
                {STEP_ICONS[0]}
              </div>
              <h3 className="text-base font-bold text-slate-100">
                {lang === 'tr' ? 'Dil ve Kurulum Tipi Seçimi' : 'Choose Language & Setup Mode'}
              </h3>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                {lang === 'tr' ? 'Uygulama Dili / Language' : 'Language'}
              </label>
              <select
                value={lang}
                onChange={(e) => onChangeLang(e.target.value as Lang)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-100 outline-none focus:border-sky-500"
              >
                {(Object.keys(LANGUAGE_LABELS) as Lang[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setInstallMode('standard')}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                  installMode === 'standard'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <HardDrive className="h-4 w-4 text-sky-400" />
                  {lang === 'tr' ? 'Sabit Kurulum' : 'Standard Setup'}
                </div>
                <p className="text-[11px] text-slate-400">
                  {lang === 'tr'
                    ? 'Ayarları AppData altında tutar (varsayılan).'
                    : 'Stores config in AppData (recommended).'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setInstallMode('portable')}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                  installMode === 'portable'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <Usb className="h-4 w-4 text-amber-400" />
                  {lang === 'tr' ? 'Taşınabilir (Portable)' : 'Portable Mode'}
                </div>
                <p className="text-[11px] text-slate-400">
                  {lang === 'tr'
                    ? 'bin, www, data, etc tek klasörde tutulur.'
                    : 'Keeps bin, www, data, etc in one folder.'}
                </p>
              </button>
            </div>

            {installMode === 'portable' && (
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={portableDir}
                  placeholder={lang === 'tr' ? 'Varsayılan: .exe yanındaki LamasCanyonData' : 'Default: LamasCanyonData next to .exe'}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-[11px] text-slate-200"
                />
                <button
                  type="button"
                  onClick={pickPortableDir}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  {lang === 'tr' ? 'Klasör Seç' : 'Browse'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="my-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950">
              {STEP_ICONS[step]}
            </div>
            <h3 className="text-lg font-bold text-slate-100">{t.steps[step - 1].title}</h3>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300">
              {t.steps[step - 1].desc}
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
                disabled={applying}
                onClick={handleFinish}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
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
