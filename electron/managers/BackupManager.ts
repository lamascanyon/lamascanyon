import { execFile } from 'node:child_process';
import { Notification } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { BackupFileInfo } from '../../shared/types';
import type { ConfigManager } from './ConfigManager';
import type { DatabaseManager } from './DatabaseManager';
import type { LogManager } from './LogManager';

const SYSTEM_DBS = new Set(['information_schema', 'mysql', 'performance_schema', 'sys']);

export class BackupManager {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(
    private configManager: ConfigManager,
    private databaseManager: DatabaseManager,
    private logManager: LogManager
  ) {}

  startScheduler(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      void this.checkAndRunScheduledBackup();
    }, 30_000);
  }

  stopScheduler(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private isDueNow(): boolean {
    const { backupSchedule } = this.configManager.get();
    if (!backupSchedule.enabled) return false;

    const now = new Date();
    const [targetH, targetM] = backupSchedule.time.split(':').map((n) => parseInt(n, 10) || 0);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const targetMinutes = targetH * 60 + targetM;

    if (nowMinutes < targetMinutes) return false;

    // Prevent running twice on the same calendar day
    if (backupSchedule.lastBackupAt) {
      const last = new Date(backupSchedule.lastBackupAt);
      if (
        last.getFullYear() === now.getFullYear() &&
        last.getMonth() === now.getMonth() &&
        last.getDate() === now.getDate()
      ) {
        return false;
      }
    }

    if (backupSchedule.frequency === 'daily') {
      return true;
    }

    if (backupSchedule.frequency === 'weekly') {
      return backupSchedule.daysOfWeek.includes(now.getDay());
    }

    if (backupSchedule.frequency === 'monthly') {
      return now.getDate() === backupSchedule.dayOfMonth;
    }

    if (backupSchedule.frequency === 'custom') {
      if (backupSchedule.daysOfWeek.length > 0 && !backupSchedule.daysOfWeek.includes(now.getDay())) {
        return false;
      }
      if (!backupSchedule.lastBackupAt) return true;
      const diffDays = (now.getTime() - backupSchedule.lastBackupAt) / (1000 * 60 * 60 * 24);
      return diffDays >= Math.max(1, backupSchedule.intervalDays);
    }

    return false;
  }

  private async checkAndRunScheduledBackup(): Promise<void> {
    if (this.isRunning || !this.isDueNow()) return;
    try {
      const file = await this.runFullBackup();
      if (Notification.isSupported()) {
        new Notification({
          title: 'LamasCanyon Otomatik Yedekleme',
          body: `Tam yedek alındı: ${path.basename(file)}`,
        }).show();
      }
    } catch (err) {
      this.logManager.add('backup', 'error', `Scheduled backup failed: ${String(err)}`);
    }
  }

  listBackups(): BackupFileInfo[] {
    const { backupSchedule } = this.configManager.get();
    const dir = backupSchedule.backupDir;
    if (!fs.existsSync(dir)) return [];

    try {
      return fs
        .readdirSync(dir)
        .filter((f) => f.toLowerCase().endsWith('.zip'))
        .map((name) => {
          const full = path.join(dir, name);
          const stat = fs.statSync(full);
          return {
            name,
            path: full,
            sizeBytes: stat.size,
            createdAt: stat.mtimeMs,
          };
        })
        .sort((a, b) => b.createdAt - a.createdAt);
    } catch {
      return [];
    }
  }

  deleteBackup(filePath: string): void {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  async restoreBackup(zipPath: string): Promise<{ databasesRestored: number; wwwRestored: boolean; etcRestored: boolean }> {
    if (this.isRunning) {
      throw new Error('Şu anda başka bir yedekleme veya geri yükleme işlemi devam ediyor.');
    }
    if (!fs.existsSync(zipPath)) {
      throw new Error(`Yedek dosyası bulunamadı: ${zipPath}`);
    }

    this.isRunning = true;
    const config = this.configManager.get();
    const extractDir = path.join(os.tmpdir(), `lamascanyon-restore-${Date.now()}`);
    fs.mkdirSync(extractDir, { recursive: true });

    let databasesRestored = 0;
    let wwwRestored = false;
    let etcRestored = false;

    try {
      this.logManager.add('backup', 'info', `Restoring backup from ${zipPath}...`);

      await new Promise<void>((resolve, reject) => {
        execFile(
          'powershell.exe',
          [
            '-NoProfile',
            '-Command',
            `Expand-Archive -Path '${zipPath}' -DestinationPath '${extractDir}' -Force`,
          ],
          { windowsHide: true },
          (err, _stdout, stderr) => {
            if (err) reject(new Error(stderr || err.message));
            else resolve();
          }
        );
      });

      const etcSrc = path.join(extractDir, 'etc');
      if (fs.existsSync(etcSrc)) {
        fs.cpSync(etcSrc, config.etcRoot, { recursive: true, force: true });
        etcRestored = true;
      }

      const wwwSrc = path.join(extractDir, 'www');
      if (fs.existsSync(wwwSrc)) {
        if (!fs.existsSync(config.wwwRoot)) fs.mkdirSync(config.wwwRoot, { recursive: true });
        fs.cpSync(wwwSrc, config.wwwRoot, { recursive: true, force: true });
        wwwRestored = true;
      }

      const dbSrc = path.join(extractDir, 'databases');
      if (fs.existsSync(dbSrc)) {
        const sqlFiles = fs.readdirSync(dbSrc).filter((f) => f.toLowerCase().endsWith('.sql'));
        for (const file of sqlFiles) {
          const dbName = path.basename(file, '.sql');
          try {
            await this.databaseManager.createDatabase(dbName);
            await this.databaseManager.importDatabase(dbName, path.join(dbSrc, file));
            databasesRestored++;
          } catch (err) {
            this.logManager.add('backup', 'warn', `Could not restore DB ${dbName}: ${String(err)}`);
          }
        }
      }

      this.logManager.add(
        'backup',
        'info',
        `Backup restored (DBs=${databasesRestored}, www=${wwwRestored}, etc=${etcRestored})`
      );
      return { databasesRestored, wwwRestored, etcRestored };
    } finally {
      if (fs.existsSync(extractDir)) {
        fs.rmSync(extractDir, { recursive: true, force: true });
      }
      this.isRunning = false;
    }
  }

  async runFullBackup(): Promise<string> {
    if (this.isRunning) {
      throw new Error('Bir yedekleme işlemi zaten devam ediyor.');
    }
    this.isRunning = true;

    const config = this.configManager.get();
    const sched = config.backupSchedule;
    const backupDir = sched.backupDir;
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const stamp = new Date()
      .toISOString()
      .replace(/[:T]/g, '-')
      .slice(0, 16);
    const stagingDir = path.join(os.tmpdir(), `lamascanyon-backup-${Date.now()}`);
    const outZip = path.join(backupDir, `lamascanyon-full-${stamp}.zip`);

    fs.mkdirSync(stagingDir, { recursive: true });

    try {
      this.logManager.add('backup', 'info', 'Starting full backup...');

      // 1. Export all MySQL databases
      if (sched.includeDatabases) {
        const dbDir = path.join(stagingDir, 'databases');
        fs.mkdirSync(dbDir, { recursive: true });
        try {
          const dbs = (await this.databaseManager.listDatabases()).filter(
            (d) => !SYSTEM_DBS.has(d.toLowerCase())
          );
          for (const db of dbs) {
            await this.databaseManager.exportDatabase(db, path.join(dbDir, `${db}.sql`));
          }
          this.logManager.add('backup', 'info', `Backed up ${dbs.length} MySQL database(s).`);
        } catch (err) {
          this.logManager.add('backup', 'warn', `MySQL backup skipped: ${String(err)}`);
        }
      }

      // 2. Copy wwwRoot (excluding heavy node_modules/.git)
      if (sched.includeWww && fs.existsSync(config.wwwRoot)) {
        const wwwDest = path.join(stagingDir, 'www');
        fs.cpSync(config.wwwRoot, wwwDest, {
          recursive: true,
          filter: (src) => {
            const base = path.basename(src).toLowerCase();
            return base !== 'node_modules' && base !== '.git' && base !== 'localforge';
          },
        });
      }

      // 3. Copy etcRoot (vhosts, ssl, mysql ini)
      if (sched.includeConfig && fs.existsSync(config.etcRoot)) {
        const etcDest = path.join(stagingDir, 'etc');
        fs.cpSync(config.etcRoot, etcDest, {
          recursive: true,
          filter: (src) => path.basename(src).toLowerCase() !== 'tmp',
        });
      }

      // 4. Compress into single .zip archive
      await new Promise<void>((resolve, reject) => {
        execFile(
          'powershell.exe',
          [
            '-NoProfile',
            '-Command',
            `Compress-Archive -Path '${stagingDir}\\*' -DestinationPath '${outZip}' -Force`,
          ],
          { windowsHide: true },
          (err, _stdout, stderr) => {
            if (err) reject(new Error(stderr || err.message));
            else resolve();
          }
        );
      });

      // 5. Enforce retention (keepLast)
      if (sched.keepLast > 0) {
        const all = this.listBackups();
        for (const old of all.slice(sched.keepLast)) {
          this.deleteBackup(old.path);
        }
      }

      this.configManager.update({
        backupSchedule: {
          ...sched,
          lastBackupAt: Date.now(),
          lastBackupStatus: `Başarılı: ${path.basename(outZip)}`,
        },
      });

      this.logManager.add('backup', 'info', `Full backup saved to ${outZip}`);
      return outZip;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.configManager.update({
        backupSchedule: {
          ...sched,
          lastBackupStatus: `Hata: ${msg}`,
        },
      });
      throw err;
    } finally {
      if (fs.existsSync(stagingDir)) {
        fs.rmSync(stagingDir, { recursive: true, force: true });
      }
      this.isRunning = false;
    }
  }
}
