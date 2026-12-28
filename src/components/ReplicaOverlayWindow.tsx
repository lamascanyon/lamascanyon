import React, { useEffect, useRef, useState } from 'react';
import { Crop, EyeOff, Pin, RotateCcw, X } from 'lucide-react';

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ReplicaOverlayWindow: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  const sourceId = params.get('sourceId') || '';
  const title = params.get('title') || 'Window Replica';

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [opacity, setOpacity] = useState(95);
  const [clickThrough, setClickThrough] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCur, setDragCur] = useState<{ x: number; y: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    const startCapture = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            mandatory: {
              chromeMediaSource: 'desktop',
              chromeMediaSourceId: sourceId,
            },
          } as unknown as MediaTrackConstraints,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    };
    if (sourceId) void startCapture();
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [sourceId]);

  useEffect(() => {
    if (!cropRect) return;
    let raf = 0;
    const render = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.videoWidth > 0 && video.videoHeight > 0) {
        const sx = Math.floor(cropRect.x * video.videoWidth);
        const sy = Math.floor(cropRect.y * video.videoHeight);
        const sw = Math.max(16, Math.floor(cropRect.w * video.videoWidth));
        const sh = Math.max(16, Math.floor(cropRect.h * video.videoHeight));
        if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
          canvas.width = Math.max(1, canvas.clientWidth);
          canvas.height = Math.max(1, canvas.clientHeight);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [cropRect]);

  const handleToggleTop = () => {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    void window.localforge.replica.setAlwaysOnTop(next);
  };

  const handleOpacity = (val: number) => {
    setOpacity(val);
    void window.localforge.replica.setOpacity(val / 100);
  };

  const handleToggleClickThrough = () => {
    const next = !clickThrough;
    setClickThrough(next);
    void window.localforge.replica.setClickThrough(next);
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

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden border border-slate-700 bg-slate-950 text-slate-100 select-none">
      {/* Floating Control Bar (Hover-safe even in Click-Through mode) */}
      <div
        onMouseEnter={() => {
          if (clickThrough) void window.localforge.replica.setClickThrough(false);
        }}
        onMouseLeave={() => {
          if (clickThrough) void window.localforge.replica.setClickThrough(true);
        }}
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
        className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-2.5 py-1.5 text-[11px]"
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
            min={30}
            max={100}
            value={opacity}
            onChange={(e) => handleOpacity(Number(e.target.value))}
            title={`Saydamlık: %${opacity}`}
            className="w-14 accent-sky-500"
          />
          <button
            type="button"
            onClick={handleToggleTop}
            title="Her Zaman Üstte"
            className={`rounded p-1 transition ${alwaysOnTop ? 'bg-sky-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <Pin className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCropMode((v) => !v)}
            title="Bölge Kırp"
            className={`rounded p-1 transition ${cropMode ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Crop className="h-3.5 w-3.5" />
          </button>
          {cropRect && (
            <button
              type="button"
              onClick={() => setCropRect(null)}
              title="Kırpmayı Sıfırla"
              className="rounded p-1 text-emerald-300 hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleClickThrough}
            title="Tıklama Geçirgenliği (Hayalet Mod)"
            className={`rounded p-1 transition ${clickThrough ? 'bg-purple-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <EyeOff className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void window.localforge.replica.resize(375, 667)}
            title="Mobil Boyut (375x667)"
            className="rounded px-1.5 py-0.5 text-[10px] font-bold text-slate-300 hover:bg-slate-800"
          >
            📱
          </button>
          <button
            type="button"
            onClick={() => void window.localforge.replica.close()}
            title="Kapat"
            className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Live Video / Cropped Canvas Area */}
      <div
        ref={containerRef}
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
          className={`h-full w-full object-contain ${cropRect ? 'hidden' : 'block'}`}
        />
        {cropRect && <canvas ref={canvasRef} className="block h-full w-full" />}
        {cropMode && (
          <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 rounded-full bg-amber-500 px-3 py-0.5 text-[11px] font-bold text-slate-950 shadow">
            Kırpmak istediğiniz alanı sürükleyip seçin
          </div>
        )}
        {previewBox && (
          <div
            style={previewBox}
            className="pointer-events-none absolute border-2 border-amber-400 bg-amber-400/15"
          />
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-rose-300">
            Pencere yakalanamadı: {error}
          </div>
        )}
      </div>
    </div>
  );
};
