import React, { useEffect, useState } from 'react';
import { Terminal, Trash2, ExternalLink, FileText, FolderOpen } from 'lucide-react';
import type { LogEntry } from '../../shared/types';
import type { Lang, Translations } from '../i18n';
import { L, XS } from '../i18nExtra';

interface TerminalLogsViewProps {
  logs: LogEntry[];
  etcRoot: string;
  onClearLogs: () => void;
  onOpenExternalTerminal: () => void;
  t: Translations['terminal'];
  lang: Lang;
}

export const TerminalLogsView: React.FC<TerminalLogsViewProps> = ({
  logs,
  etcRoot,
  onClearLogs,
  onOpenExternalTerminal,
  t,
  lang,
}) => {
  const [command, setCommand] = useState('php -v');
  const [cmdOutput, setCmdOutput] = useState<string>('');
  const [running, setRunning] = useState(false);
  const [pathSegs, setPathSegs] = useState<string[]>([]);
  const [logFiles, setLogFiles] = useState<Array<{ name: string; path: string; size: number }>>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [fileContent, setFileContent] = useState<string>('');

  useEffect(() => {
    void window.localforge.terminal.getPathSegments().then(setPathSegs);
    void window.localforge.logs.listFiles().then(setLogFiles);
  }, []);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;
    setRunning(true);
    try {
      const res = await window.localforge.terminal.runCommand(command);
      setCmdOutput([res.stdout, res.stderr].filter(Boolean).join('\n') || `(${L(lang, XS.exitCode)}: ${res.code})`);
    } finally {
      setRunning(false);
    }
  };

  const handleSelectLogFile = async (filePath: string) => {
    setSelectedFile(filePath);
    if (!filePath) {
      setFileContent('');
      return;
    }
    const content = await window.localforge.logs.readFileTail(filePath);
    setFileContent(content || t.emptyFile);
  };

  return (
    <div className="flex h-full flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">{t.title}</h2>
          <p className="text-xs text-slate-400">{t.subtitle}</p>
        </div>
        <button
          onClick={onOpenExternalTerminal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {t.openExternal}
        </button>
      </div>

      {/* Quick Command Runner */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-slate-100">
          <Terminal className="h-4 w-4 text-emerald-400" />
          {t.quickRun}
        </div>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {pathSegs.map((p) => (
            <span
              key={p}
              className="rounded bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-slate-400"
            >
              {p}
            </span>
          ))}
        </div>

        <form onSubmit={handleRun} className="flex gap-2">
          <input
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="php -v, node -v, composer -V..."
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
          />
          <button
            disabled={running}
            type="submit"
            className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {running ? t.running : t.run}
          </button>
        </form>

        {cmdOutput && (
          <pre className="mt-3 max-h-48 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-200">
            {cmdOutput}
          </pre>
        )}
      </div>

      {/* Live App Logs & Service Log Files */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-100">{t.liveLogs}</span>
            <button
              onClick={onClearLogs}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700"
            >
              <Trash2 className="h-3 w-3" />
              {t.clear}
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px]">
            {logs.length === 0 ? (
              <div className="text-slate-600">{L(lang, XS.noLogsYet)}</div>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="leading-relaxed">
                  <span className="text-slate-500">
                    [{new Date(l.timestamp).toLocaleTimeString()}]
                  </span>{' '}
                  <span className="text-sky-400">[{l.source}]</span>{' '}
                  <span
                    className={
                      l.level === 'error'
                        ? 'text-rose-400'
                        : l.level === 'warn'
                        ? 'text-amber-300'
                        : 'text-slate-200'
                    }
                  >
                    {l.message}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex min-h-0 flex-col rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
              <FileText className="h-4 w-4 text-sky-400" />
              {t.logFiles}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={selectedFile}
                onChange={(e) => handleSelectLogFile(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 outline-none"
              >
                <option value="">{t.selectFile}</option>
                {logFiles.map((f) => (
                  <option key={f.path} value={f.path}>
                    {f.name} ({Math.round(f.size / 1024)} KB)
                  </option>
                ))}
              </select>
              {selectedFile && (
                <button
                  onClick={() => window.localforge.shell.openPath(selectedFile)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
                  title={t.openExternally}
                >
                  <ExternalLink className="h-3 w-3 text-sky-400" />
                  {t.openExternally}
                </button>
              )}
              <button
                onClick={() => window.localforge.shell.openPath(`${etcRoot}\\logs`)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
                title={t.openFolder}
              >
                <FolderOpen className="h-3 w-3 text-amber-400" />
              </button>
            </div>
          </div>
          <pre className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
            {fileContent || t.selectHint}
          </pre>
        </div>
      </div>
    </div>
  );
};
