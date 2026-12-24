import React, { useEffect, useState } from 'react';
import { Database, Plus, Trash2, Mail, RefreshCw, ExternalLink, Download, Loader2, Upload } from 'lucide-react';
import type { AppConfig, MailpitMessage } from '../../shared/types';

interface ToolsViewProps {
  config: AppConfig;
  onOpenExternal: (url: string) => void;
}

export const ToolsView: React.FC<ToolsViewProps> = ({ config, onOpenExternal }) => {
  const [dbs, setDbs] = useState<string[]>([]);
  const [newDb, setNewDb] = useState('');
  const [dbError, setDbError] = useState<string | null>(null);
  const [sql, setSql] = useState('SHOW VARIABLES LIKE "version";');
  const [sqlOut, setSqlOut] = useState('');
  const [messages, setMessages] = useState<MailpitMessage[]>([]);
  const [pmaInstalled, setPmaInstalled] = useState(false);
  const [installingPma, setInstallingPma] = useState(false);
  const [pmaMsg, setPmaMsg] = useState<string | null>(null);

  const loadDbs = async () => {
    setDbError(null);
    try {
      const list = await window.localforge.db.listDatabases();
      setDbs(list);
    } catch (err) {
      setDbError(err instanceof Error ? err.message : String(err));
      setDbs([]);
    }
  };

  const loadMail = async () => {
    const msgs = await window.localforge.mailpit.getMessages();
    setMessages(msgs);
  };

  useEffect(() => {
    void loadDbs();
    void loadMail();
    void window.localforge.packages.isPhpMyAdminInstalled().then(setPmaInstalled);
  }, []);

  const handleInstallPma = async () => {
    setInstallingPma(true);
    setPmaMsg(null);
    try {
      await window.localforge.packages.installPhpMyAdmin();
      setPmaInstalled(true);
      setPmaMsg('phpMyAdmin kuruldu! Apache/Nginx yeniden başlatıldığında /phpmyadmin üzerinden açılır.');
    } catch (err) {
      setPmaMsg(`Hata: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setInstallingPma(false);
    }
  };

  const handleCreateDb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDb.trim()) return;
    try {
      await window.localforge.db.createDatabase(newDb.trim());
      setNewDb('');
      await loadDbs();
    } catch (err) {
      setDbError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDropDb = async (name: string) => {
    try {
      await window.localforge.db.dropDatabase(name);
      await loadDbs();
    } catch (err) {
      setDbError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleExportDb = async (name: string) => {
    try {
      const saved = await window.localforge.db.exportDatabase(name);
      if (saved) setSqlOut(`Yedek alındı: ${saved}`);
    } catch (err) {
      setDbError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleImportDb = async (name: string) => {
    try {
      const imported = await window.localforge.db.importDatabase(name);
      if (imported) setSqlOut(`${name} içine aktarıldı: ${imported}`);
    } catch (err) {
      setDbError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRunSql = async () => {
    try {
      const out = await window.localforge.db.runQuery(sql);
      setSqlOut(out || '(Sorgu başarıyla çalıştırıldı)');
    } catch (err) {
      setSqlOut(`Hata: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="flex h-full flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Veritabanı &amp; Mail</h2>
          <p className="text-xs text-slate-400">
            MySQL veritabanı yönetimi, SQL yedekleme/içe aktarma ve Mailpit yerel e-posta yakalayıcı.
          </p>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-2">
      {/* MySQL Database Manager */}
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Database className="h-4 w-4 text-amber-400" />
            MySQL Veritabanları
          </div>
          <div className="flex items-center gap-2">
            {pmaInstalled ? (
              <button
                onClick={() =>
                  onOpenExternal(`http://localhost:${config.ports.http}/phpmyadmin`)
                }
                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-500"
              >
                <ExternalLink className="h-3 w-3" />
                phpMyAdmin
              </button>
            ) : (
              <button
                disabled={installingPma}
                onClick={handleInstallPma}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/20 disabled:opacity-50"
              >
                {installingPma ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Download className="h-3 w-3" />
                )}
                phpMyAdmin Kur
              </button>
            )}
            <button
              onClick={() => window.localforge.db.openHeidiSql()}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
            >
              HeidiSQL Aç
            </button>
            <button
              onClick={loadDbs}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
              title="Yenile"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {pmaMsg && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
            {pmaMsg}
          </div>
        )}

        <form onSubmit={handleCreateDb} className="flex gap-2">
          <input
            type="text"
            placeholder="Yeni veritabanı adı..."
            value={newDb}
            onChange={(e) => setNewDb(e.target.value)}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Oluştur
          </button>
        </form>

        {dbError && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300">
            MySQL bağlantısı kurulamadı (servisin çalıştığından emin olun): {dbError}
          </div>
        )}

        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {dbs.map((db) => (
            <div
              key={db}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-1.5 text-xs"
            >
              <span className="font-mono text-slate-200">{db}</span>
              {!['information_schema', 'mysql', 'performance_schema', 'sys'].includes(db) && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleExportDb(db)}
                    className="text-slate-400 hover:text-sky-400"
                    title="SQL Dışa Aktar (Export)"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleImportDb(db)}
                    className="text-slate-400 hover:text-emerald-400"
                    title="SQL İçe Aktar (Import)"
                  >
                    <Upload className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDropDb(db)}
                    className="text-slate-500 hover:text-rose-400"
                    title="Veritabanını Sil"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-2 border-t border-slate-800 pt-3">
          <div className="text-xs font-medium text-slate-300">Hızlı SQL Çalıştır</div>
          <textarea
            rows={2}
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
          />
          <button
            onClick={handleRunSql}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Sorguyu Çalıştır
          </button>
          {sqlOut && (
            <pre className="max-h-28 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-[11px] text-emerald-300">
              {sqlOut}
            </pre>
          )}
        </div>
      </div>

      {/* Mailpit Mail Catcher */}
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Mail className="h-4 w-4 text-sky-400" />
            Mailpit — Yerel E-posta Yakalayıcı
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenExternal(`http://127.0.0.1:${config.ports.mailpitUi}`)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Web Arayüzü
            </button>
            <button
              onClick={loadMail}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
          SMTP: <span className="font-mono text-slate-200">127.0.0.1:{config.ports.mailpitSmtp}</span>{' '}
          · Web UI:{' '}
          <span className="font-mono text-slate-200">http://127.0.0.1:{config.ports.mailpitUi}</span>
        </div>

        {messages.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            Yakalanmış e-posta yok (veya Mailpit servisi durdurulmuş).
          </div>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {messages.map((m) => (
              <div
                key={m.ID}
                className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs"
              >
                <div className="flex items-center justify-between font-semibold text-slate-100">
                  <span>{m.Subject || '(Konu yok)'}</span>
                  <span className="text-[10px] font-normal text-slate-500">
                    {new Date(m.Created).toLocaleTimeString()}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-sky-400">
                  {m.From?.Address} → {m.To?.map((t) => t.Address).join(', ')}
                </div>
                {m.Snippet && <p className="mt-1 truncate text-slate-400">{m.Snippet}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
