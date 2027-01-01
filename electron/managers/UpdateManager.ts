import { app, Notification, shell } from 'electron';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import type { AnnouncementInfo, UpdateCheckResult } from '../../shared/types';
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

  private isVersionAtMost(current: string, maxVer: string): boolean {
    return !this.compareSemver(current, maxVer);
  }

  async fetchAnnouncement(): Promise<AnnouncementInfo | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`https://${GITHUB_OWNER}.github.io/${GITHUB_REPO}/announcements.json?t=${Date.now()}`, {
        signal: controller.signal,
        headers: { 'User-Agent': `LamasCanyon/${app.getVersion()}` },
      });
      clearTimeout(timeout);
      if (!res.ok) return null;
      const data = (await res.json()) as AnnouncementInfo;
      if (!data || !data.active || !data.id) return null;

      const currentVersion = app.getVersion();
      if (data.minAffectedVersion && this.compareSemver(data.minAffectedVersion, currentVersion)) {
        return null;
      }
      if (data.maxAffectedVersion && !this.isVersionAtMost(currentVersion, data.maxAffectedVersion)) {
        return null;
      }
      return data;
    } catch {
      return null;
    }
  }

  private async checkViaWebRedirect(currentVersion: string, fallbackUrl: string): Promise<{
    latestVersion: string;
    releaseUrl: string;
    downloadUrl: string | null;
    releaseNotes: string;
  } | null> {
    try {
      const res = await fetch(`https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`, {
        redirect: 'follow',
        headers: { 'User-Agent': `LamasCanyon/${currentVersion}` },
      });
      if (!res.ok) return null;
      const match = res.url.match(/\/releases\/tag\/v?([0-9]+\.[0-9]+(?:\.[0-9]+)?)/i);
      if (!match) return null;
      const latestVersion = match[1];
      const downloadUrl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/v${latestVersion}/LamasCanyon.Setup.${latestVersion}.exe`;
      return {
        latestVersion,
        releaseUrl: res.url || fallbackUrl,
        downloadUrl,
        releaseNotes: '',
      };
    } catch {
      return null;
    }
  }

  async checkForUpdates(notifyIfAvailable = false): Promise<UpdateCheckResult> {
    const currentVersion = app.getVersion();
    const fallbackUrl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;

    try {
      let latestVersion = currentVersion;
      let releaseUrl = fallbackUrl;
      let downloadUrl: string | null = null;
      let releaseNotes = '';

      const res = await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': `LamasCanyon/${currentVersion}`,
          },
        }
      );

      if (res.ok) {
        const data = (await res.json()) as GitHubReleaseResponse;
        latestVersion = (data.tag_name ?? currentVersion).replace(/^v/i, '');
        releaseUrl = data.html_url || fallbackUrl;
        releaseNotes = data.body ?? '';

        const exeAssets = (data.assets ?? []).filter(
          (a) => a.name?.toLowerCase().endsWith('.exe') && a.browser_download_url
        );
        const preferredAsset =
          exeAssets.find((a) => a.name!.toLowerCase().includes('setup')) ?? exeAssets[0];
        downloadUrl = preferredAsset?.browser_download_url ?? null;
      } else {
        // Fallback to github.com/releases/latest redirect (bypasses api.github.com 60/hr IP rate limit / HTTP 403)
        const webRes = await this.checkViaWebRedirect(currentVersion, fallbackUrl);
        if (!webRes) {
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
        latestVersion = webRes.latestVersion;
        releaseUrl = webRes.releaseUrl;
        downloadUrl = webRes.downloadUrl;
        releaseNotes = webRes.releaseNotes;
      }

      const hasUpdate = this.compareSemver(latestVersion, currentVersion);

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
        releaseNotes,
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

    // Clean up older downloaded update installers in temp to save disk space
    try {
      const tmpRoot = app.getPath('temp');
      for (const f of fs.readdirSync(tmpRoot)) {
        if (f.startsWith('lamascanyon-update-') && f.endsWith('.exe') && path.join(tmpRoot, f) !== tempFile) {
          try { fs.rmSync(path.join(tmpRoot, f), { force: true }); } catch {}
        }
      }
    } catch {}

    // Write a tiny .cmd launcher to avoid Node spawn quote-escaping bugs with `cmd /c start "" "..." /S`.
    // `ping -n 3` waits ~2s for LamasCanyon.exe to exit cleanly before launching the silent NSIS installer.
    const batFile = path.join(app.getPath('temp'), `lamascanyon-run-${Date.now()}.cmd`);
    const batContent = `@echo off\r\nping -n 3 127.0.0.1 >nul\r\nstart "" "${tempFile}" /S\r\ndel "%~f0"\r\n`;
    fs.writeFileSync(batFile, batContent, 'utf8');

    const child = spawn('cmd.exe', ['/c', batFile], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();

    app.exit(0);
  }
}
