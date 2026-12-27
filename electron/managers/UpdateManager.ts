import { app, Notification, shell } from 'electron';
import { EventEmitter } from 'node:events';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { UpdateCheckResult } from '../../shared/types';
import type { LogManager } from './LogManager';

const GITHUB_OWNER = 'lamascanyon';
const GITHUB_REPO = 'lamascanyon';

interface GitHubReleaseResponse {
  tag_name?: string;
  html_url?: string;
  body?: string;
  assets?: Array<{
    name?: string;
    browser_download_url?: string;
  }>;
}

export class UpdateManager extends EventEmitter {
  private lastNotifiedVersion: string | null = null;

  constructor(private logManager: LogManager) {
    super();
  }

  private compareSemver(latest: string, current: string): boolean {
    const clean = (v: string) =>
      v
        .replace(/^v/i, '')
        .split('-')[0]
        .split('.')
        .map((n) => parseInt(n, 10) || 0);
    const a = clean(latest);
    const b = clean(current);
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const av = a[i] ?? 0;
      const bv = b[i] ?? 0;
      if (av > bv) return true;
      if (av < bv) return false;
    }
    return false;
  }

  async checkForUpdates(notifyIfAvailable = false): Promise<UpdateCheckResult> {
    const currentVersion = app.getVersion();
    const fallbackUrl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;

    try {
      const res = await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': `LamasCanyon/${currentVersion}`,
          },
        }
      );

      if (!res.ok) {
        return {
          currentVersion,
          latestVersion: currentVersion,
          hasUpdate: false,
          releaseUrl: fallbackUrl,
          downloadUrl: null,
          releaseNotes: '',
          error: res.status === 404 ? 'Henüz yayınlanmış bir sürüm bulunamadı.' : `HTTP ${res.status}`,
        };
      }

      const data = (await res.json()) as GitHubReleaseResponse;
      const latestVersion = (data.tag_name ?? currentVersion).replace(/^v/i, '');
      const hasUpdate = this.compareSemver(latestVersion, currentVersion);
      const releaseUrl = data.html_url || fallbackUrl;

      const isPortable = Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
      const exeAssets = (data.assets ?? []).filter(
        (a) => a.name?.toLowerCase().endsWith('.exe') && a.browser_download_url
      );

      const preferredAsset = isPortable
        ? exeAssets.find((a) => !a.name!.toLowerCase().includes('setup')) ?? exeAssets[0]
        : exeAssets.find((a) => a.name!.toLowerCase().includes('setup')) ?? exeAssets[0];

      const downloadUrl = preferredAsset?.browser_download_url ?? null;

      if (hasUpdate && notifyIfAvailable && this.lastNotifiedVersion !== latestVersion) {
        this.lastNotifiedVersion = latestVersion;
        this.logManager.add('updater', 'info', `New version available: v${latestVersion}`);
        if (Notification.isSupported()) {
          const notif = new Notification({
            title: `LamasCanyon v${latestVersion} Yayınlandı!`,
            body: 'Uygulama içinden tek tıkla güncelleyebilirsiniz.',
          });
          notif.on('click', () => {
            void shell.openExternal(downloadUrl || releaseUrl);
          });
          notif.show();
        }
      }

      return {
        currentVersion,
        latestVersion,
        hasUpdate,
        releaseUrl,
        downloadUrl,
        releaseNotes: data.body ?? '',
      };
    } catch (err) {
      return {
        currentVersion,
        latestVersion: currentVersion,
        hasUpdate: false,
        releaseUrl: fallbackUrl,
        downloadUrl: null,
        releaseNotes: '',
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async downloadAndInstall(downloadUrl: string, onBeforeExit: () => Promise<void>): Promise<void> {
    const fileName = path.basename(new URL(downloadUrl).pathname) || 'LamasCanyon-Update.exe';
    const tempFile = path.join(app.getPath('temp'), `lamascanyon-update-${Date.now()}-${fileName}`);

    this.logManager.add('updater', 'info', `Downloading update from ${downloadUrl}...`);
    this.emit('progress', 0);

    const res = await fetch(downloadUrl, {
      headers: { 'User-Agent': `LamasCanyon/${app.getVersion()}` },
    });
    if (!res.ok || !res.body) {
      throw new Error(`İndirme başarısız (HTTP ${res.status})`);
    }

    const totalBytes = Number(res.headers.get('content-length') || 0);
    let receivedBytes = 0;
    const writer = fs.createWriteStream(tempFile);
    const reader = res.body.getReader();

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          writer.write(Buffer.from(value));
          receivedBytes += value.byteLength;
          if (totalBytes > 0) {
            this.emit('progress', Math.min(99, Math.round((receivedBytes / totalBytes) * 100)));
          }
        }
      }

      await new Promise<void>((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
        writer.end();
      });
    } catch (err) {
      writer.destroy();
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
      throw err;
    }

    this.emit('progress', 100);
    this.logManager.add('updater', 'info', `Update downloaded to ${tempFile}. Installing...`);

    await onBeforeExit();

    const portableExe = process.env.PORTABLE_EXECUTABLE_FILE;
    if (portableExe) {
      // Replace portable executable after current process exits, then relaunch
      const psScript = `
        Start-Sleep -Milliseconds 1200;
        Copy-Item -Force '${tempFile}' '${portableExe}';
        Remove-Item -Force '${tempFile}' -ErrorAction SilentlyContinue;
        Start-Process '${portableExe}';
      `.trim();
      spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psScript], {
        detached: true,
        stdio: 'ignore',
      }).unref();
    } else {
      // Launch one-click NSIS Setup installer
      spawn(tempFile, [], {
        detached: true,
        stdio: 'ignore',
      }).unref();
    }

    app.exit(0);
  }
}
