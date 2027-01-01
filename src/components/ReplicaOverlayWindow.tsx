import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Crop,
  ExternalLink,
  EyeOff,
  Maximize2,
  Minimize2,
  Pin,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';

import { getSavedLang, L, XS } from '../i18nExtra';

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SavedRegion {
  id: string;
  name: string;
  rect: CropRect;
}

const SAVED_REGIONS_KEY = 'lamas-replica-regions';

export const ReplicaOverlayWindow: React.FC = () => {
  const lang = getSavedLang();
  const params = new URLSearchParams(window.location.search);
  const initialSourceId = params.get('sourceId') || '';
  const title = params.get('title') || 'Window Replica';
  const [activeSourceId, setActiveSourceId] = useState(initialSourceId);
  const [retryNonce, setRetryNonce] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fallbackImgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [useFallbackCapture, setUseFallbackCapture] = useState(false);
  const initialFallbackUrlRef = useRef<string | null>(null);

  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [opacity, setOpacity] = useState(95);
  const [clickThrough, setClickThrough] = useState(false);
  const [compactMode, setCompactMode] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCur, setDragCur] = useState<{ x: number; y: number } | null>(null);
  const [showExtras, setShowExtras] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [savedRegions, setSavedRegions] = useState<SavedRegion[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_REGIONS_KEY);
      return raw ? (JSON.parse(raw) as SavedRegion[]) : [];
    } catch {
      return [];
    }
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(SAVED_REGIONS_KEY, JSON.stringify(savedRegions));
  }, [savedRegions]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    const tryCapture = async (constraints: MediaStreamConstraints): Promise<MediaStream> => {
      return navigator.mediaDevices.getUserMedia(constraints);
    };
    const startCapture = async () => {
      setError(null);
      setUseFallbackCapture(false);
      initialFallbackUrlRef.current = null;
      try {
        try {
          stream = await tryCapture({
            audio: false,
            video: {
              mandatory: {
                chromeMediaSource: 'desktop',
                chromeMediaSourceId: activeSourceId,
              },
            } as unknown as MediaTrackConstraints,
          });
        } catch {
          stream = await tryCapture({
            audio: false,
            video: {
              mandatory: {
                chromeMediaSource: 'desktop',
                chromeMediaSourceId: activeSourceId,
                maxWidth: 1920,
                maxHeight: 1080,
                maxFrameRate: 30,
              },
            } as unknown as MediaTrackConstraints,
          });
        }
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        if (!cancelled) {
          // Automatically fall back to desktopCapturer live frame polling (works on DirectX/protected windows)
          const firstFrame = await window.localforge.replica.grabFrame(activeSourceId).catch(() => null);
          if (!cancelled && firstFrame) {
            initialFallbackUrlRef.current = firstFrame;
            setUseFallbackCapture(true);
          } else if (!cancelled) {
            setError(err instanceof Error ? err.message : String(err));
          }
        }
      }
    };
    if (activeSourceId) void startCapture();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [activeSourceId, retryNonce]);

  useEffect(() => {
    if (!useFallbackCapture || !activeSourceId) return;
    let cancelled = false;
    let timer: number | undefined;
    if (fallbackImgRef.current && initialFallbackUrlRef.current) {
      fallbackImgRef.current.src = initialFallbackUrlRef.current;
    }
    const poll = async () => {
      if (cancelled) return;
      try {
        const frame = await window.localforge.replica.grabFrame(activeSourceId);
        if (!cancelled && frame && fallbackImgRef.current) {
          fallbackImgRef.current.src = frame;
        }
      } catch {
        // keep last good frame
      }
      if (!cancelled) {
        timer = window.setTimeout(() => {
          void poll();
        }, 16);
      }
    };
    timer = window.setTimeout(() => {
      void poll();
    }, 16);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [useFallbackCapture, activeSourceId]);

  const handleFallbackToScreen = useCallback(async () => {
    try {
      const sources = await window.localforge.replica.listSources();
      const screenSrc = sources.find((s) => s.id.startsWith('screen:'));
      if (screenSrc) {
        setError(null);
        setActiveSourceId(screenSrc.id);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!cropRect) return;
    let raf = 0;
    const render = () => {
      const video = videoRef.current;
      const img = fallbackImgRef.current;
      const canvas = canvasRef.current;
      const srcEl = useFallbackCapture ? img : video;
      const srcW = useFallbackCapture ? (img?.naturalWidth ?? 0) : (video?.videoWidth ?? 0);
      const srcH = useFallbackCapture ? (img?.naturalHeight ?? 0) : (video?.videoHeight ?? 0);
      if (srcEl && canvas && srcW > 0 && srcH > 0) {
        const sx = Math.floor(cropRect.x * srcW);
        const sy = Math.floor(cropRect.y * srcH);
        const sw = Math.max(16, Math.floor(cropRect.w * srcW));
        const sh = Math.max(16, Math.floor(cropRect.h * srcH));
        if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
          canvas.width = Math.max(1, canvas.clientWidth);
          canvas.height = Math.max(1, canvas.clientHeight);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(srcEl, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [cropRect, useFallbackCapture]);

  const handleToggleTop = useCallback(() => {
    setAlwaysOnTop((prev) => {
      const next = !prev;
      void window.localforge.replica.setAlwaysOnTop(next);
      return next;
    });
  }, []);

  const handleToggleClickThrough = useCallback(() => {
    setClickThrough((prev) => {
      const next = !prev;
      void window.localforge.replica.setClickThrough(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && cropMode) {
        setCropMode(false);
        setDragStart(null);
        setDragCur(null);
      } else if (e.key === 'Escape' && isFullscreen) {
        void window.localforge.replica.toggleFullscreen().then(setIsFullscreen);
      } else if (e.ctrlKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setCompactMode((v) => !v);
      } else if (e.ctrlKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        handleToggleTop();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        handleToggleClickThrough();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cropMode, isFullscreen, handleToggleTop, handleToggleClickThrough]);

  const handleOpacity = (val: number) => {
    setOpacity(val);
    void window.localforge.replica.setOpacity(val / 100);
  };

  const handleCopySnapshot = async () => {
    const video = videoRef.current;
    const img = fallbackImgRef.current;
    const srcEl = useFallbackCapture ? img : video;
    const srcW = useFallbackCapture ? (img?.naturalWidth ?? 0) : (video?.videoWidth ?? 0);
    const srcH = useFallbackCapture ? (img?.naturalHeight ?? 0) : (video?.videoHeight ?? 0);
    if (!srcEl || srcW === 0 || srcH === 0) return;
    const off = document.createElement('canvas');
    if (cropRect) {
      const sx = Math.floor(cropRect.x * srcW);
      const sy = Math.floor(cropRect.y * srcH);
      const sw = Math.max(16, Math.floor(cropRect.w * srcW));
      const sh = Math.max(16, Math.floor(cropRect.h * srcH));
      off.width = sw;
      off.height = sh;
      off.getContext('2d')?.drawImage(srcEl, sx, sy, sw, sh, 0, 0, sw, sh);
    } else {
      off.width = srcW;
      off.height = srcH;
      off.getContext('2d')?.drawImage(srcEl, 0, 0);
    }
    const ok = await window.localforge.replica.copySnapshot(off.toDataURL('image/png'));
    if (ok) {
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 1800);
    }
  };

  const handleSaveRegion = () => {
    if (!cropRect) return;
    const label = `${title.slice(0, 18)} (${Math.round(cropRect.w * 100)}%×${Math.round(cropRect.h * 100)}%)`;
    setSavedRegions((prev) => [
      { id: String(Date.now()), name: label, rect: cropRect },
      ...prev.slice(0, 7),
    ]);
  };

  const finishCropDrag = (endX: number, endY: number) => {
    if (!dragStart || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x1 = Math.max(0, Math.min(rect.width, dragStart.x)) / rect.width;
    const y1 = Math.max(0, Math.min(rect.height, dragStart.y)) / rect.height;
    const x2 = Math.max(0, Math.min(rect.width, endX)) / rect.width;
    const y2 = Math.max(0, Math.min(rect.height, endY)) / rect.height;
    const x = Math.min(x1, x2);
    const y = Math.min(y1, y2);
    const w = Math.abs(x2 - x1);
    const h = Math.abs(y2 - y1);
    if (w > 0.04 && h > 0.04) {
      setCropRect({ x, y, w, h });
    }
    setDragStart(null);
    setDragCur(null);
    setCropMode(false);
  };

  const previewBox =
    dragStart && dragCur
      ? {
          left: Math.min(dragStart.x, dragCur.x),
          top: Math.min(dragStart.y, dragCur.y),
          width: Math.abs(dragCur.x - dragStart.x),
          height: Math.abs(dragCur.y - dragStart.y),
        }
      : null;

  const showToolbar = !compactMode || hovered || showExtras;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative flex h-screen w-screen flex-col overflow-hidden border border-slate-700 bg-slate-950 text-slate-100 select-none"
    >
      {/* Floating Control Bar (Hover-safe even in Click-Through mode) */}
      {showToolbar && (
        <div
          onMouseEnter={() => {
            if (clickThrough) void window.localforge.replica.setClickThrough(false);
          }}
          onMouseLeave={() => {
            if (clickThrough) void window.localforge.replica.setClickThrough(true);
          }}
          style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
          className="z-20 flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-2.5 py-1.5 text-[11px]"
        >
          <div className="min-w-0 truncate font-semibold text-amber-300" title={title}>
            {title}
          </div>
          <div
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            className="flex shrink-0 items-center gap-1"
          >
            <input
              type="range"
              min={25}
              max={100}
              value={opacity}
              onChange={(e) => handleOpacity(Number(e.target.value))}
              title={`${L(lang, XS.ovOpacity)}: %${opacity}`}
              className="w-14 accent-sky-500"
            />
            <button
              type="button"
              onClick={handleToggleTop}
              title={L(lang, XS.ovTopMost)}
              className={`rounded p-1 transition ${alwaysOnTop ? 'bg-sky-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCropMode((v) => !v)}
              title={L(lang, XS.ovCrop)}
              className={`rounded p-1 transition ${cropMode ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              <Crop className="h-3.5 w-3.5" />
            </button>
            {cropRect && (
              <>
                <button
                  type="button"
                  onClick={handleSaveRegion}
                  title={L(lang, XS.ovSaveRegion)}
                  className="rounded p-1 text-amber-300 hover:bg-slate-800"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCropRect(null)}
                  title={L(lang, XS.ovResetCrop)}
                  className="rounded p-1 text-emerald-300 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleToggleClickThrough}
              title={L(lang, XS.ovClickThrough)}
              className={`rounded p-1 transition ${clickThrough ? 'bg-purple-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleCopySnapshot()}
              title={L(lang, XS.ovSnapshot)}
              className="rounded p-1 text-slate-300 hover:bg-slate-800"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void window.localforge.replica.focusTarget(title)}
              title={L(lang, XS.ovFocusTarget)}
              className="rounded p-1 text-slate-300 hover:bg-slate-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCompactMode((v) => !v)}
              title={L(lang, XS.ovCompact)}
              className={`rounded p-1 transition ${compactMode ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              {compactMode ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setShowExtras((v) => !v)}
              title={L(lang, XS.ovExtras)}
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${showExtras ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              ⚙
            </button>
            <button
              type="button"
              onClick={() => void window.localforge.replica.close()}
              title={L(lang, XS.closeTip)}
              className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Extras Drawer: Corners, Size Presets & Saved Regions */}
      {showExtras && showToolbar && (
        <div
          onMouseEnter={() => {
            if (clickThrough) void window.localforge.replica.setClickThrough(false);
          }}
          className="z-20 space-y-2 border-b border-slate-800 bg-slate-900/95 px-3 py-2 text-[11px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <span className="text-slate-400">{L(lang, XS.ovCorner)}</span>
              {(
                [
                  ['tl', '↖'],
                  ['tr', '↗'],
                  ['bl', '↙'],
                  ['br', '↘'],
                ] as const
              ).map(([corner, icon]) => (
                <button
                  key={corner}
                  type="button"
                  onClick={() => void window.localforge.replica.snapCorner(corner)}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-bold hover:border-sky-500"
                >
                  {icon}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <span className="text-slate-400">{L(lang, XS.ovSize)}</span>
              {[
                ['S', 320, 200],
                ['M', 480, 300],
                ['L', 640, 400],
                ['📱', 375, 667],
              ].map(([label, w, h]) => (
                <button
                  key={String(label)}
                  type="button"
                  onClick={() => void window.localforge.replica.resize(Number(w), Number(h))}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-semibold hover:border-sky-500"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {savedRegions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-1.5">
              <span className="text-slate-400">{L(lang, XS.ovSavedRegs)}</span>
              {savedRegions.map((reg) => (
                <div key={reg.id} className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-0.5">
                  <button
                    type="button"
                    onClick={() => setCropRect(reg.rect)}
                    className="text-sky-300 hover:underline"
                  >
                    {reg.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavedRegions((prev) => prev.filter((r) => r.id !== reg.id))}
                    className="text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Video / Cropped Canvas Area */}
      <div
        ref={containerRef}
        onDoubleClick={() => {
          if (cropMode) return;
          void window.localforge.replica.toggleFullscreen().then(setIsFullscreen);
        }}
        onMouseDown={(e) => {
          if (!cropMode || !containerRef.current) return;
          const r = containerRef.current.getBoundingClientRect();
          const pt = { x: e.clientX - r.left, y: e.clientY - r.top };
          setDragStart(pt);
          setDragCur(pt);
        }}
        onMouseMove={(e) => {
          if (!cropMode || !dragStart || !containerRef.current) return;
          const r = containerRef.current.getBoundingClientRect();
          setDragCur({ x: e.clientX - r.left, y: e.clientY - r.top });
        }}
        onMouseUp={(e) => {
          if (!cropMode || !dragStart || !containerRef.current) return;
          const r = containerRef.current.getBoundingClientRect();
          finishCropDrag(e.clientX - r.left, e.clientY - r.top);
        }}
        className={`relative min-h-0 flex-1 overflow-hidden bg-black ${cropMode ? 'cursor-crosshair' : ''}`}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`h-full w-full object-contain ${cropRect || useFallbackCapture ? 'hidden' : 'block'}`}
        />
        {useFallbackCapture && (
          <img
            ref={fallbackImgRef}
            alt={title}
            decoding="async"
            draggable={false}
            className={`h-full w-full object-contain ${cropRect ? 'hidden' : 'block'}`}
          />
        )}
        {useFallbackCapture && !error && (
          <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded-md bg-slate-900/90 px-2.5 py-1 text-[10px] text-slate-300 shadow backdrop-blur">
            <span>{L(lang, XS.ovLiveFrame)}</span>
            <button
              type="button"
              onClick={() => void handleFallbackToScreen()}
              className="rounded bg-sky-600 px-2 py-0.5 font-semibold text-white hover:bg-sky-500"
            >
              {L(lang, XS.ovScreenMode)}
            </button>
          </div>
        )}
        {cropRect && <canvas ref={canvasRef} className="block h-full w-full" />}
        {cropMode && (
          <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 rounded-full bg-amber-500 px-3 py-0.5 text-[11px] font-bold text-slate-950 shadow">
            {L(lang, XS.ovCropGuide)}
          </div>
        )}
        {copiedToast && (
          <div className="pointer-events-none absolute right-2 bottom-2 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow">
            {L(lang, XS.ovCopied)}
          </div>
        )}
        {previewBox && (
          <div
            style={previewBox}
            className="pointer-events-none absolute border-2 border-amber-400 bg-amber-400/15"
          />
        )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/90 p-5 text-center text-xs">
            <div className="font-semibold text-rose-300">
              {L(lang, XS.ovCapErr)}: {error}
            </div>
            <div className="max-w-xs text-[11px] text-slate-400">
              {L(lang, XS.ovCapHint)}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => void handleFallbackToScreen()}
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-500"
              >
                {L(lang, XS.ovScreenBtn)}
              </button>
              <button
                type="button"
                onClick={() => setRetryNonce((n) => n + 1)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
              >
                {L(lang, XS.ovRetryBtn)}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
