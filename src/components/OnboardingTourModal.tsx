import React, { useState } from 'react';
import { Server, Globe, Package, RefreshCw, X, ArrowRight, ArrowLeft } from 'lucide-react';
import type { Translations } from '../i18n';

interface OnboardingTourModalProps {
  t: Translations['tour'];
  onClose: () => void;
}

const STEP_ICONS = [
  <Server key="srv" className="h-8 w-8 text-sky-400" />,
  <Globe key="glb" className="h-8 w-8 text-emerald-400" />,
  <Package key="pkg" className="h-8 w-8 text-amber-400" />,
  <RefreshCw key="upd" className="h-8 w-8 text-cyan-400" />,
];

export const OnboardingTourModal: React.FC<OnboardingTourModalProps> = ({ t, onClose }) => {
  const [step, setStep] = useState(0);
  const total = t.steps.length;
  const current = t.steps[step];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="./logo.png" alt="LamasCanyon" className="h-7 w-7 rounded-lg" />
            <span className="text-xs font-bold tracking-wide text-slate-300">
              LamasCanyon · {step + 1} / {total}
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

        <div className="my-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950">
            {STEP_ICONS[step]}
          </div>
          <h3 className="text-lg font-bold text-slate-100">{current.title}</h3>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300">{current.desc}</p>
        </div>

        <div className="mb-5 flex justify-center gap-1.5">
          {t.steps.map((_, idx) => (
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
            {step < total - 1 ? (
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
