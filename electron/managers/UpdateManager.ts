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

    // Write a temporary PowerShell script that waits for the app PID to exit,
    // shows a clean progress dialog while running the silent NSIS installer (/S) with UAC,
    // falls back to interactive Setup if silent exit code != 0, and relaunches the app.
    const exePath = process.execPath.replace(/'/g, "''");
    const setupPath = tempFile.replace(/'/g, "''");
    const installDir = path.dirname(process.execPath).replace(/'/g, "''");
    const psFile = path.join(app.getPath('temp'), `lamascanyon-updater-${Date.now()}.ps1`);
    const psContent = `
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

Wait-Process -Id ${process.pid} -Timeout 10 -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 400

$proc = $null
try {
  $proc = Start-Process -FilePath '${setupPath}' -ArgumentList '/S', "/D=${installDir}" -Verb RunAs -PassThru
} catch {
  Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue
  exit 1
}

if (-not $proc) {
  Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue
  exit 1
}

$form = New-Object System.Windows.Forms.Form
$form.Text = 'LamasCanyon'
$form.FormBorderStyle = 'FixedDialog'
$form.ControlBox = $false
$form.TopMost = $true
$form.StartPosition = 'CenterScreen'
$form.Size = New-Object System.Drawing.Size(400, 125)
$form.BackColor = [System.Drawing.Color]::FromArgb(13, 22, 36)

$title = New-Object System.Windows.Forms.Label
$title.Text = 'LamasCanyon Güncelleniyor...'
$title.ForeColor = [System.Drawing.Color]::FromArgb(235, 212, 122)
$title.Font = New-Object System.Drawing.Font('Segoe UI', 11, [System.Drawing.FontStyle]::Bold)
$title.Location = New-Object System.Drawing.Point(18, 14)
$title.AutoSize = $true
$form.Controls.Add($title)

$sub = New-Object System.Windows.Forms.Label
$sub.Text = 'Yeni sürüm kuruluyor, tamamlanınca program otomatik açılacaktır.'
$sub.ForeColor = [System.Drawing.Color]::FromArgb(184, 199, 218)
$sub.Font = New-Object System.Drawing.Font('Segoe UI', 8.5)
$sub.Location = New-Object System.Drawing.Point(18, 40)
$sub.AutoSize = $true
$form.Controls.Add($sub)

$bar = New-Object System.Windows.Forms.ProgressBar
$bar.Style = 'Marquee'
$bar.MarqueeAnimationSpeed = 28
$bar.Location = New-Object System.Drawing.Point(18, 68)
$bar.Size = New-Object System.Drawing.Size(348, 14)
$form.Controls.Add($bar)

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 250
$timer.Add_Tick({
  if ($proc.HasExited) {
    $timer.Stop()
    $form.Close()
    if ($proc.ExitCode -ne 0) {
      Start-Process -FilePath '${setupPath}' -Verb RunAs
    } else {
      Remove-Item -LiteralPath '${setupPath}' -Force -ErrorAction SilentlyContinue
      Start-Process -FilePath '${exePath}'
    }
  }
})
$timer.Start()

[void]$form.ShowDialog()
Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue
`.trim();

    fs.writeFileSync(psFile, psContent, 'utf8');

    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-STA', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-File', psFile],
      { detached: true, stdio: 'ignore', windowsHide: true }
    );
    child.unref();

    app.exit(0);
  }
}
