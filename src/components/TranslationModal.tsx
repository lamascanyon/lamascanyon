import React, { useMemo, useState } from 'react';
import { getAllTranslationRows, type CustomLangItem } from '../customI18n';

interface TranslationModalProps {
  isOpen: boolean;
  isTr: boolean;
  initialLang: CustomLangItem | null;
  onClose: () => void;
  onSaved: (savedCode: string) => Promise<void> | void;
}

export const TranslationModal: React.FC<TranslationModalProps> = ({
  isOpen,
  isTr,
  initialLang,
  onClose,
  onSaved,
}) => {
  const allRows = useMemo(() => getAllTranslationRows(), []);
  const [code, setCode] = useState(initialLang?.code || 'pt');
  const [name, setName] = useState(initialLang?.name || 'Português');
  const [map, setMap] = useState<Record<string, string>>(() => ({ ...(initialLang?.translations || {}) }));
  const [search, setSearch] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const missingCount = allRows.filter((r) => !map[r.key] || !map[r.key].trim()).length;

  const filtered = allRows.filter((r) => {
    const isMiss = !map[r.key] || !map[r.key].trim();
    if (onlyMissing && !isMiss) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      r.key.toLowerCase().includes(q) ||
      r.en.toLowerCase().includes(q) ||
      r.tr.toLowerCase().includes(q) ||
      (map[r.key] || '').toLowerCase().includes(q)
    );
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const savedCode = await window.localforge.languages.save({
        code: code.trim().toLowerCase() || 'custom',
        name: name.trim() || code.toUpperCase(),
        translations: map,
      });
      await onSaved(savedCode);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    await window.localforge.languages.exportFile({
      code: code.trim().toLowerCase() || 'custom',
      name: name.trim() || code.toUpperCase(),
      translations: map,
    });
  };

  const handleImport = async () => {
    const imported = await window.localforge.languages.importFile();
    if (imported) {
      setCode(imported.code);
      setName(imported.name);
      setMap({ ...imported.translations });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="flex h-[84vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/70 px-5 py-3.5">
          <div>
            <h3 className="text-base font-bold text-amber-300">
              {isTr ? '🌐 Dil & Çeviri Stüdyosu' : '🌐 Language & Translation Studio'}
            </h3>
            <p className="text-xs text-slate-400">
              {isTr
                ? 'Kullanıcı dil dosyaları güncellemelerde otomatik korunur ve dışa aktarılabilir.'
                : 'User translation files are preserved across updates and can be exported/shared.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleImport}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700"
            >
              📥 {isTr ? 'İçe Aktar (.json)' : 'Import (.json)'}
            </button>
            <button
              onClick={handleExport}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700"
            >
              📤 {isTr ? 'Dışa Aktar (.json)' : 'Export (.json)'}
            </button>
            <button
              onClick={onClose}
              className="rounded-lg px-2.5 py-1.5 text-sm font-bold text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Meta & Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-800 bg-slate-900 px-5 py-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400">{isTr ? 'Kod:' : 'Code:'}</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-mono text-white outline-none focus:border-sky-500"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400">{isTr ? 'Dil Adı:' : 'Name:'}</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-40 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white outline-none focus:border-sky-500"
            />
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isTr ? 'Anahtar veya metin ara...' : 'Search key or text...'}
            className="min-w-[180px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs text-white outline-none focus:border-sky-500"
          />
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-amber-300">
            <input
              type="checkbox"
              checked={onlyMissing}
              onChange={(e) => setOnlyMissing(e.target.checked)}
              className="accent-amber-400"
            />
            {isTr ? `Yalnızca Eksikler (${missingCount})` : `Only Missing (${missingCount})`}
          </label>
        </div>

        {/* Missing Keys Alert */}
        {missingCount > 0 && (
          <div className="border-b border-amber-500/30 bg-amber-500/15 px-5 py-2 text-xs font-semibold text-amber-300">
            {isTr
              ? `⚠ ${missingCount} adet yeni veya çevrilmemiş metin var — lütfen sarı ile işaretlenen satırları çevirin!`
              : `⚠ ${missingCount} untranslated / new-version keys found — please translate the highlighted yellow rows!`}
          </div>
        )}

        {/* Table */}
        <div className="flex-1 overflow-auto p-4">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="w-1/3 px-2 py-2">English (Ref)</th>
                <th className="w-1/3 px-2 py-2">Türkçe</th>
                <th className="w-1/3 px-2 py-2">{isTr ? 'Çeviriniz' : 'Your Translation'}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const val = map[r.key] || '';
                const isMiss = !val.trim();
                return (
                  <tr
                    key={r.key}
                    className={
                      isMiss
                        ? 'border-b border-amber-500/25 bg-amber-500/10'
                        : 'border-b border-slate-800/70 hover:bg-slate-800/30'
                    }
                  >
                    <td className="px-2 py-2 align-top">
                      <div className="font-mono text-[10px] text-slate-500">{r.key}</div>
                      <div className={isMiss ? 'text-amber-200' : 'text-slate-200'}>{r.en}</div>
                    </td>
                    <td className="px-2 py-2 align-top text-slate-400">{r.tr}</td>
                    <td className="px-2 py-2 align-top">
                      <input
                        value={val}
                        onChange={(e) => setMap((prev) => ({ ...prev, [r.key]: e.target.value }))}
                        placeholder={isMiss ? (isTr ? 'Çeviri bekleniyor...' : 'Needs translation...') : ''}
                        className={
                          isMiss
                            ? 'w-full rounded border border-amber-400/50 bg-amber-950/40 px-2 py-1 text-xs text-amber-100 placeholder-amber-400/60 outline-none focus:border-amber-300'
                            : 'w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white outline-none focus:border-sky-500'
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/70 px-5 py-3">
          <span className="text-xs text-slate-400">
            {filtered.length} / {allRows.length} {isTr ? 'metin' : 'keys'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-1.5 text-xs font-semibold hover:bg-slate-700"
            >
              {isTr ? 'İptal' : 'Cancel'}
            </button>
            <button
              disabled={saving}
              onClick={handleSave}
              className="rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {saving ? (isTr ? 'Kaydediliyor...' : 'Saving...') : (isTr ? '💾 Kaydet & Uygula' : '💾 Save & Apply')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
