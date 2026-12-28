import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Monitor, PictureInPicture2, RefreshCw, Search, Layers, XCircle } from 'lucide-react';
import type { ReplicaSource } from '../../shared/types';

export const ReplicaView: React.FC = () => {
  const [sources, setSources] = useState<ReplicaSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [opacity, setOpacity] = useState(95);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);

  const loadSources = useCallback(async () => {
    setLoading(true);
    try {
      const list = await window.localforge.replica.listSources();
      setSources(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sources;
    return sources.filter((s) => s.name.toLowerCase().includes(q));
  }, [sources, search]);

  const handleOpen = async (src: ReplicaSource) => {
    await window.localforge.replica.open({
      sourceId: src.id,
      title: src.name,
      width: 520,
      height: 320,
      opacity: opacity / 100,
      alwaysOnTop,
    });
  };

  return (
    <div className="flex h-full flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-100">
            <PictureInPicture2 className="h-5 w-5 text-sky-400" />
            Pencere Replikası (Modern OnTopReplica)
          </h2>
          <p className="text-xs text-slate-400">
            İstediğiniz açık pencereyi veya ekranı her zaman üstte kalan, saydam, kırpılabilir ve tıklama geçirgen canlı önizleme penceresine dönüştürün.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void window.localforge.replica.closeAll()}
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            <XCircle className="h-3.5 w-3.5" />
            Tümünü Kapat
          </button>
          <button
            type="button"
            onClick={() => void loadSources()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Pencereleri Yenile
          </button>
        </div>
      </div>

      {/* Quick Launch Options */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Açık pencere veya ekran ara (ör. Chrome, VS Code, Terminal)..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 text-slate-300">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={alwaysOnTop}
              onChange={(e) => setAlwaysOnTop(e.target.checked)}
              className="h-4 w-4 accent-sky-500"
            />
            Her Zaman Üstte Başlat
          </label>
          <label className="flex items-center gap-2">
            <span>Saydamlık: %{opacity}</span>
            <input
              type="range"
              min={30}
              max={100}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-24 accent-sky-500"
            />
          </label>
        </div>
      </div>

      {/* Window / Screen Thumbnails Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((src) => (
            <div
              key={src.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 transition hover:border-sky-500/60"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
                <img
                  src={src.thumbnailDataUrl}
                  alt={src.name}
                  className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.02]"
                />
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-slate-950/85 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                  {src.isScreen ? <Monitor className="h-3 w-3 text-amber-400" /> : <Layers className="h-3 w-3 text-sky-400" />}
                  {src.isScreen ? 'Ekran' : 'Pencere'}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                <div className="line-clamp-2 text-xs font-semibold text-slate-100" title={src.name}>
                  {src.name}
                </div>
                <button
                  type="button"
                  onClick={() => void handleOpen(src)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-500"
                >
                  <PictureInPicture2 className="h-3.5 w-3.5" />
                  Replikayı Aç
                </button>
              </div>
            </div>
          ))}
          {!loading && filtered.length === 0 && (
            <div className="col-span-full rounded-xl border border-slate-800 bg-slate-900/70 p-8 text-center text-xs text-slate-400">
              Eşleşen açık pencere bulunamadı. Yenile butonuna tıklayarak tekrar tarayabilirsiniz.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
