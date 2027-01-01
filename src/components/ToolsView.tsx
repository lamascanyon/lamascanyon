import React, { useEffect, useState } from 'react';
import {
  Database,
  Plus,
  Trash2,
  Mail,
  RefreshCw,
  ExternalLink,
  Download,
  Loader2,
  Upload,
  Archive,
  CalendarClock,
  FolderOpen,
  Save,
  RotateCcw,
} from 'lucide-react';
import type { AppConfig, BackupFileInfo, BackupSchedule, MailpitMessage } from '../../shared/types';
import type { Translations } from '../i18n';

interface ToolsViewProps {
  config: AppConfig;
  onOpenExternal: (url: string) => void;
  onSaveBackupSchedule: (schedule: BackupSchedule) => Promise<void>;
  t: Translations['tools'];
}

const WEEK_DAYS = [
  { id: 1, label: 'Pzt / Mon' },
  { id: 2, label: 'Sal / Tue' },
  { id: 3, label: 'Çar / Wed' },
  { id: 4, label: 'Per / Thu' },
  { id: 5, label: 'Cum / Fri' },
  { id: 6, label: 'Cmt / Sat' },
  { id: 0, label: 'Paz / Sun' },
];

export const ToolsView: React.FC<ToolsViewProps> = ({
  config,
  onOpenExternal,
  onSaveBackupSchedule,
  t,
}) => {
  const [subTab, setSubTab] = useState<'db' | 'backup'>('db');
  const [dbs, setDbs] = useState<string[]>([]);
  const [newDb, setNewDb] = useState('');
  const [dbError, setDbError] = useState<string | null>(null);
  const [sql, setSql] = useState('SHOW VARIABLES LIKE "version";');
  const [sqlOut, setSqlOut] = useState('');
  const [messages, setMessages] = useState<MailpitMessage[]>([]);
  const [pmaInstalled, setPmaInstalled] = useState(false);
  const [installingPma, setInstallingPma] = useState(false);
  const [pmaMsg, setPmaMsg] = useState<string | null>(null);

  // Backup state
  const [schedule, setSchedule] = useState<BackupSchedule>(config.backupSchedule);
  const [backups, setBackups] = useState<BackupFileInfo[]>([]);
  const [backingUp, setBackingUp] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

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

  const loadBackups = async () => {
    setBackups(await window.localforge.backup.list());
  };

  useEffect(() => {
    void loadDbs();
    void loadMail();
    void loadBackups();
    void window.localforge.packages.isPhpMyAdminInstalled().then(setPmaInstalled);
  }, []);

  const handleRunBackupNow = async () => {
    setBackingUp(true);
    setBackupMsg(null);
    try {
      const file = await window.localforge.backup.runNow();
      setBackupMsg(`✓ ${file}`);
      await loadBackups();
    } catch (err) {
      setBackupMsg(`Hata: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBackingUp(false);
    }
  };

  const toggleDay = (dayId: number) => {
    setSchedule((prev) => {
      const exists = prev.daysOfWeek.includes(dayId);
      return {
        ...prev,
        daysOfWeek: exists
          ? prev.daysOfWeek.filter((d) => d !== dayId)
          : [...prev.daysOfWeek, dayId],
      };
    });
  };

  const handleInstallPma = async (version: '5' | '6' = '5') => {
    setInstallingPma(true);
    setPmaMsg(null);
    try {
      await window.localforge.packages.installPhpMyAdmin(version);
      setPmaInstalled(true);
      setPmaMsg(
        `phpMyAdmin ${version === '6' ? '6.0 (PHP 8.4/8.5)' : '5.x'} kuruldu! Apache/Nginx yeniden başlatıldığında /phpmyadmin üzerinden açılır.`
      );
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
          <h2 className="text-base font-semibold text-slate-100">{t.title}</h2>
          <p className="text-xs text-slate-400">{t.subtitle}</p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1 text-xs">
          <button
            onClick={() => setSubTab('db')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              subTab === 'db' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.tabDbMail}
          </button>
          <button
            onClick={() => setSubTab('backup')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              subTab === 'backup' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.tabBackup}
          </button>
        </div>
      </div>

      {subTab === 'backup' ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-y-auto pr-1 lg:grid-cols-2">
          {/* Backup Schedule Config */}
          <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <CalendarClock className="h-4 w-4 text-sky-400" />
                {t.backupScheduleTitle}
              </div>
              <button
                disabled={backingUp}
                onClick={handleRunBackupNow}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {backingUp ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Archive className="h-3.5 w-3.5" />}
                {backingUp ? t.backingUp : t.backupNow}
              </button>
            </div>

            {backupMsg && (
              <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-2.5 font-mono text-[11px] text-sky-200">
                {backupMsg}
              </div>
            )}

            <label className="flex items-center gap-2 font-medium text-slate-200">
              <input
                type="checkbox"
                checked={schedule.enabled}
                onChange={(e) => setSchedule({ ...schedule, enabled: e.target.checked })}
                className="h-4 w-4 accent-sky-500"
              />
              {t.backupEnabled}
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-slate-400">Sıklık / Frequency</label>
                <select
                  value={schedule.frequency}
                  onChange={(e) =>
                    setSchedule({ ...schedule, frequency: e.target.value as BackupSchedule['frequency'] })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                >
                  <option value="daily">{t.freqDaily}</option>
                  <option value="weekly">{t.freqWeekly}</option>
                  <option value="monthly">{t.freqMonthly}</option>
                  <option value="custom">{t.freqCustom}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-slate-400">{t.timeLabel}</label>
                <input
                  type="time"
                  value={schedule.time}
                  onChange={(e) => setSchedule({ ...schedule, time: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {(schedule.frequency === 'weekly' || schedule.frequency === 'custom') && (
              <div>
                <label className="mb-1.5 block text-slate-400">{t.daysLabel}</label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((d) => {
                    const active = schedule.daysOfWeek.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => toggleDay(d.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? 'bg-sky-600 text-white'
                            : 'border border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {schedule.frequency === 'monthly' && (
              <div>
                <label className="mb-1 block text-slate-400">{t.dayOfMonthLabel} (1–31)</label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={schedule.dayOfMonth}
                  onChange={(e) =>
                    setSchedule({ ...schedule, dayOfMonth: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })
                  }
                  className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                />
              </div>
            )}

            {schedule.frequency === 'custom' && (
              <div>
                <label className="mb-1 block text-slate-400">{t.intervalDaysLabel}</label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={schedule.intervalDays}
                  onChange={(e) =>
                    setSchedule({ ...schedule, intervalDays: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100 outline-none focus:border-sky-500"
                />
              </div>
            )}

            <div className="space-y-2 border-t border-slate-800 pt-3">
              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={schedule.includeDatabases}
                  onChange={(e) => setSchedule({ ...schedule, includeDatabases: e.target.checked })}
                  className="h-4 w-4 accent-sky-500"
                />
                {t.includeDbs}
              </label>
              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={schedule.includeWww}
                  onChange={(e) => setSchedule({ ...schedule, includeWww: e.target.checked })}
                  className="h-4 w-4 accent-sky-500"
                />
                {t.includeWww}
              </label>
              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={schedule.includeConfig}
                  onChange={(e) => setSchedule({ ...schedule, includeConfig: e.target.checked })}
                  className="h-4 w-4 accent-sky-500"
                />
                {t.includeEtc}
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-slate-400">{t.backupDirLabel}</label>
                <div className="flex gap-1.5">
                  <input
                    value={schedule.backupDir}
                    onChange={(e) => setSchedule({ ...schedule, backupDir: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-slate-100 outline-none"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const d = await window.localforge.config.pickDirectory(t.backupDirLabel);
                      if (d) setSchedule({ ...schedule, backupDir: d });
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-slate-200 hover:bg-slate-700"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-slate-400">{t.keepLastLabel}</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={schedule.keepLast}
                  onChange={(e) => setSchedule({ ...schedule, keepLast: Math.max(1, Number(e.target.value) || 1) })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await onSaveBackupSchedule(schedule);
                await loadBackups();
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 font-semibold text-white hover:bg-sky-500"
            >
              <Save className="h-3.5 w-3.5" />
              {t.saveSchedule}
            </button>
          </div>

          {/* Existing Backups List */}
          <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/70 p-5 text-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Archive className="h-4 w-4 text-amber-400" />
                {t.backupListTitle}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => window.localforge.shell.openPath(schedule.backupDir)}
                  className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-amber-400" />
                </button>
                <button
                  onClick={loadBackups}
                  className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {backups.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-slate-500">
                {t.noBackups}
              </div>
            ) : (
              <div className="space-y-2 overflow-y-auto pr-1">
                {backups.map((b) => (
                  <div
                    key={b.path}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3"
                  >
                    <div>
                      <div className="font-mono font-semibold text-slate-100">{b.name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {(b.sizeBytes / (1024 * 1024)).toFixed(2)} MB ·{' '}
                        {new Date(b.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        disabled={backingUp}
                        onClick={async () => {
                          setBackingUp(true);
                          setBackupMsg(null);
                          try {
                            const res = await window.localforge.backup.restore(b.path);
                            setBackupMsg(
                              `✓ Yedek geri yüklendi (DB: ${res.databasesRestored}, www: ${res.wwwRestored ? '✓' : '—'}, etc: ${res.etcRestored ? '✓' : '—'})`
                            );
                            await loadDbs();
                          } catch (err) {
                            setBackupMsg(`Hata: ${err instanceof Error ? err.message : String(err)}`);
                          } finally {
                            setBackingUp(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20 disabled:opacity-40"
                        title="Bu Yedeğe Dön (Geri Yükle)"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Geri Yükle
                      </button>
                      <button
                        onClick={async () => {
                          await window.localforge.backup.deleteFile(b.path);
                          await loadBackups();
                        }}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-2">
      {/* MySQL Database Manager */}
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Database className="h-4 w-4 text-amber-400" />
            {t.mysqlTitle}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pmaInstalled && (
              <button
                onClick={() =>
                  onOpenExternal(`http://localhost:${config.ports.http}/phpmyadmin`)
                }
                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-500"
              >
                <ExternalLink className="h-3 w-3" />
                phpMyAdmin
              </button>
            )}
            <button
              disabled={installingPma}
              onClick={() => void handleInstallPma('5')}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/20 disabled:opacity-50"
            >
              {installingPma ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Download className="h-3 w-3" />
              )}
              phpMyAdmin 5 Kur
            </button>
            <button
              disabled={installingPma}
              onClick={() => void handleInstallPma('6')}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
              title="PHP 8.4 / 8.5 uyumlu phpMyAdmin 6.0"
            >
              {installingPma ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Download className="h-3 w-3" />
              )}
              phpMyAdmin 6 Kur
            </button>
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
            placeholder={t.newDbPlaceholder}
            value={newDb}
            onChange={(e) => setNewDb(e.target.value)}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.create}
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
          <div className="text-xs font-medium text-slate-300">{t.quickSql}</div>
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
            {t.runSql}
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
            {t.mailpitTitle}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenExternal(`http://127.0.0.1:${config.ports.mailpitUi}`)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.webUi}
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
          <div className="py-12 text-center text-xs text-slate-500">{t.noMail}</div>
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
      )}
    </div>
  );
};
