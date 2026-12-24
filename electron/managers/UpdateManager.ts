import { app, Notification, shell } from 'electron';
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

export class UpdateManager {
  constructor(private logManager: LogManager) {}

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

      const exeAsset = data.assets?.find(
        (a) => a.name?.toLowerCase().endsWith('.exe') && a.browser_download_url
      );
      const downloadUrl = exeAsset?.browser_download_url ?? null;

      if (hasUpdate && notifyIfAvailable) {
        this.logManager.add('updater', 'info', `New version available: v${latestVersion}`);
        if (Notification.isSupported()) {
          const notif = new Notification({
            title: `LamasCanyon v${latestVersion} Yayınlandı!`,
            body: 'Yeni sürümü indirmek için tıklayın.',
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
}
