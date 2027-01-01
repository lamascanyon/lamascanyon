import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Code2,
  FolderOpen,
  Globe,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Square,
  Terminal,
  Zap,
} from 'lucide-react';

import { L, XS } from '../i18nExtra';
import type { Lang } from '../i18n';

export interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  category: 'action' | 'site' | 'nav' | 'php';
  keywords?: string;
  run: () => void | Promise<void>;
}

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  lang: Lang;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({ open, onClose, items, lang }) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter((it) => {
        const hay = `${it.title} ${it.subtitle || ''} ${it.keywords || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 16);
  }, [items, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const iconFor = (cat: CommandItem['category'], id: string) => {
    if (cat === 'site') {
      if (id.includes('vscode')) return <Code2 className="h-4 w-4 text-sky-400" />;
      if (id.includes('term')) return <Terminal className="h-4 w-4 text-emerald-400" />;
      return <Globe className="h-4 w-4 text-amber-300" />;
    }
    if (cat === 'php') return <Zap className="h-4 w-4 text-violet-400" />;
    if (id.includes('start')) return <Play className="h-4 w-4 text-emerald-400" />;
    if (id.includes('stop')) return <Square className="h-4 w-4 text-rose-400" />;
    if (id.includes('ssl')) return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
    if (id.includes('root')) return <FolderOpen className="h-4 w-4 text-violet-400" />;
    if (id.includes('sync') || id.includes('update')) return <RefreshCw className="h-4 w-4 text-sky-400" />;
    return <Zap className="h-4 w-4 text-sky-400" />;
  };

  const execute = (item: CommandItem) => {
    onClose();
    void item.run();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-20 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-sky-500/35 bg-slate-900/95 shadow-2xl shadow-black/70"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 text-sky-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && filtered[selectedIdx]) {
                e.preventDefault();
                execute(filtered[selectedIdx]);
              }
            }}
            placeholder={L(lang, XS.cmdPlaceholder)}
            className="flex-1 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
          />
          <kbd className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">{L(lang, XS.cmdEmpty)}</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => execute(item)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition ${
                  idx === selectedIdx
                    ? 'bg-sky-600/20 text-white ring-1 ring-sky-500/40'
                    : 'text-slate-300 hover:bg-slate-800/70'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {iconFor(item.category, item.id)}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{item.title}</div>
                    {item.subtitle && (
                      <div className="truncate text-[11px] text-slate-400">{item.subtitle}</div>
                    )}
                  </div>
                </div>
                <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-400">
                  {item.category}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
