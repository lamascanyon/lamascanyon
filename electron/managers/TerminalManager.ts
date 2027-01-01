import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { BinaryManager } from './BinaryManager';
import type { ConfigManager } from './ConfigManager';

export class TerminalManager {
  constructor(
    private configManager: ConfigManager,
    private binaryManager: BinaryManager
  ) {}

  getDynamicPathSegments(): string[] {
    const segs: string[] = [];
    const add = (p?: string) => {
      if (p && fs.existsSync(p) && !segs.includes(p)) segs.push(p);
    };

    const php = this.binaryManager.getActiveBinary('php');
    add(php?.dirPath);

    const node = this.binaryManager.getActiveBinary('nodejs');
    add(node?.dirPath);

    const python = this.binaryManager.getActiveBinary('python');
    add(python?.dirPath);
    if (python) add(path.join(python.dirPath, 'Scripts'));

    const composer = this.binaryManager.getActiveBinary('composer');
    add(composer?.dirPath);

    const mysql = this.binaryManager.getActiveBinary('mysql');
    if (mysql) add(path.join(mysql.dirPath, 'bin'));

    const postgresql = this.binaryManager.getActiveBinary('postgresql');
    if (postgresql) add(path.dirname(postgresql.exePath));

    const mongodb = this.binaryManager.getActiveBinary('mongodb');
    if (mongodb) add(path.dirname(mongodb.exePath));

    const git = this.binaryManager.getActiveBinary('git');
    if (git) add(path.join(git.dirPath, 'cmd'));

    const apache = this.binaryManager.getActiveBinary('apache');
    if (apache) add(path.join(apache.dirPath, 'bin'));

    const nginx = this.binaryManager.getActiveBinary('nginx');
    add(nginx?.dirPath);

    const redis = this.binaryManager.getActiveBinary('redis');
    add(redis?.dirPath);

    const ngrok = this.binaryManager.getActiveBinary('ngrok');
    add(ngrok?.dirPath);

    return segs;
  }

  getEnvWithDynamicPath(): NodeJS.ProcessEnv {
    const segs = this.getDynamicPathSegments();
    return {
      ...process.env,
      PATH: `${segs.join(';')};${process.env.PATH ?? ''}`,
    };
  }

  openExternalTerminal(cwd?: string): void {
    const config = this.configManager.get();
    let targetCwd = cwd && fs.existsSync(cwd) ? cwd : config.wwwRoot;
    if (!fs.existsSync(targetCwd)) {
      try {
        fs.mkdirSync(targetCwd, { recursive: true });
      } catch {
        targetCwd = process.cwd();
      }
    }
    const env = this.getEnvWithDynamicPath();

    const cmder = this.binaryManager.getActiveBinary('cmder');
    if (cmder && fs.existsSync(cmder.exePath)) {
      const child = spawn(cmder.exePath, ['/START', targetCwd], {
        cwd: targetCwd,
        env,
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      });
      child.on('error', () => {});
      child.unref();
      return;
    }

    // Launch a visible PowerShell window via Start-Process (reliable from GUI Electron apps on Windows)
    const escapedCwd = targetCwd.replace(/'/g, "''");
    const psLaunch = `Start-Process -FilePath 'powershell.exe' -WorkingDirectory '${escapedCwd}' -ArgumentList '-NoExit'`;
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psLaunch],
      {
        cwd: targetCwd,
        env,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      }
    );
    child.on('error', () => {});
    child.unref();
  }

  runCommand(command: string, cwd?: string): Promise<{ stdout: string; stderr: string; code: number }> {
    const config = this.configManager.get();
    const targetCwd = cwd && fs.existsSync(cwd) ? cwd : config.wwwRoot;
    const env = this.getEnvWithDynamicPath();

    return new Promise((resolve) => {
      const child = spawn('powershell.exe', ['-NoProfile', '-Command', command], {
        cwd: targetCwd,
        env,
        windowsHide: true,
      });

      let stdout = '';
      let stderr = '';
      child.stdout?.on('data', (d: Buffer) => (stdout += d.toString('utf8')));
      child.stderr?.on('data', (d: Buffer) => (stderr += d.toString('utf8')));
      child.on('close', (code) => {
        resolve({ stdout, stderr, code: code ?? 0 });
      });
    });
  }

  private runPs(script: string): Promise<string> {
    return new Promise((resolve, reject) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-Command', script],
        { windowsHide: true },
        (err, stdout, stderr) => {
          if (err) reject(new Error(stderr || err.message));
          else resolve((stdout || '').trim());
        }
      );
    });
  }

  async isInUserPath(): Promise<boolean> {
    const segs = this.getDynamicPathSegments();
    if (segs.length === 0) return false;
    const raw = await this.runPs("[Environment]::GetEnvironmentVariable('Path', 'User')");
    const current = raw
      .split(';')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    return segs.some((s) => current.includes(s.toLowerCase()));
  }

  async addToUserPath(): Promise<string[]> {
    const segs = this.getDynamicPathSegments();
    const { binRoot } = this.configManager.get();
    const raw = await this.runPs("[Environment]::GetEnvironmentVariable('Path', 'User')");
    const existing = raw
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !s.toLowerCase().startsWith(binRoot.toLowerCase()));
    const merged = [...existing, ...segs];
    const encoded = Buffer.from(merged.join(';'), 'utf8').toString('base64');
    await this.runPs(
      `$v = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${encoded}')); [Environment]::SetEnvironmentVariable('Path', $v, 'User')`
    );
    return segs;
  }

  async removeFromUserPath(): Promise<void> {
    const { binRoot } = this.configManager.get();
    const raw = await this.runPs("[Environment]::GetEnvironmentVariable('Path', 'User')");
    const filtered = raw
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !s.toLowerCase().startsWith(binRoot.toLowerCase()));
    const encoded = Buffer.from(filtered.join(';'), 'utf8').toString('base64');
    await this.runPs(
      `$v = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${encoded}')); [Environment]::SetEnvironmentVariable('Path', $v, 'User')`
    );
  }
}
