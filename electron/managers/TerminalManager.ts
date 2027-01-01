import { spawn } from 'node:child_process';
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
    const targetCwd = cwd && fs.existsSync(cwd) ? cwd : config.wwwRoot;
    const env = this.getEnvWithDynamicPath();

    const cmder = this.binaryManager.getActiveBinary('cmder');
    if (cmder) {
      spawn(cmder.exePath, ['/START', targetCwd], {
        cwd: targetCwd,
        env,
        detached: true,
        stdio: 'ignore',
      }).unref();
      return;
    }

    // Launch a visible external console window via `cmd /c start` (required for GUI Electron apps on Windows)
    const escapedCwd = targetCwd.replace(/'/g, "''");
    spawn(
      'cmd.exe',
      ['/c', 'start', '"LamasCanyon Terminal"', 'powershell.exe', '-NoExit', '-Command', `Set-Location '${escapedCwd}'`],
      {
        cwd: targetCwd,
        env,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      }
    ).unref();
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
}
