import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { QuickAppRequest } from '../../shared/types';
import type { BinaryManager } from './BinaryManager';
import type { ConfigManager } from './ConfigManager';
import type { DatabaseManager } from './DatabaseManager';
import type { LogManager } from './LogManager';
import type { VhostManager } from './VhostManager';

export class QuickAppManager {
  constructor(
    private configManager: ConfigManager,
    private binaryManager: BinaryManager,
    private databaseManager: DatabaseManager,
    private vhostManager: VhostManager,
    private logManager: LogManager
  ) {}

  private buildEnv(): NodeJS.ProcessEnv {
    const paths: string[] = [];
    const cats = ['php', 'nodejs', 'python', 'composer', 'git', 'mysql'] as const;
    for (const c of cats) {
      const bin = this.binaryManager.getActiveBinary(c);
      if (bin) {
        paths.push(bin.dirPath);
        if (c === 'mysql') paths.push(path.join(bin.dirPath, 'bin'));
        if (c === 'git') paths.push(path.join(bin.dirPath, 'cmd'));
      }
    }
    return {
      ...process.env,
      PATH: `${paths.join(';')};${process.env.PATH ?? ''}`,
    };
  }

  private runShell(command: string, cwd: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn('cmd.exe', ['/c', command], {
        cwd,
        env: this.buildEnv(),
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let stderrTail = '';
      child.stdout?.on('data', (d: Buffer) =>
        this.logManager.add('quickapp', 'info', d.toString('utf8'))
      );
      child.stderr?.on('data', (d: Buffer) => {
        const text = d.toString('utf8');
        stderrTail = (stderrTail + text).slice(-1200);
        this.logManager.add('quickapp', 'warn', text);
      });
      child.on('error', reject);
      child.on('exit', (code) => {
        if (code === 0) resolve();
        else reject(new Error(stderrTail.trim() || `Command failed with exit code ${code}`));
      });
    });
  }

  async createApp(req: QuickAppRequest): Promise<{ projectPath: string; domain: string }> {
    const config = this.configManager.get();
    const safeName = req.projectName.trim().replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
    if (!safeName) throw new Error('Invalid project name');

    if (!fs.existsSync(config.wwwRoot)) {
      fs.mkdirSync(config.wwwRoot, { recursive: true });
    }
    const tmpDir = path.join(config.etcRoot, 'tmp');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }

    const projectPath = path.join(config.wwwRoot, safeName);
    if (fs.existsSync(projectPath)) {
      throw new Error(`Project folder already exists: ${projectPath}`);
    }

    this.logManager.add('quickapp', 'info', `Creating ${req.template} project: ${safeName}`);

    if (req.template === 'blank') {
      fs.mkdirSync(projectPath, { recursive: true });
      fs.writeFileSync(
        path.join(projectPath, 'index.php'),
        `<?php\n// ${safeName} — Created by LamasCanyon\nphpinfo();\n`,
        'utf8'
      );
    } else if (req.template === 'laravel' || req.template === 'symfony' || req.template === 'codeigniter') {
      const php = this.binaryManager.getActiveBinary('php');
      const composer = this.binaryManager.getActiveBinary('composer');
      if (!php) throw new Error('PHP kurulu değil. Önce PHP & Paketler sekmesinden PHP kurun.');
      const pkgMap = {
        laravel: 'laravel/laravel',
        symfony: 'symfony/skeleton',
        codeigniter: 'codeigniter4/appstarter',
      } as const;
      const composerPhar = composer ? path.join(composer.dirPath, 'composer.phar') : '';
      const cmd =
        composerPhar && fs.existsSync(composerPhar)
          ? `"${php.exePath}" "${composerPhar}" create-project ${pkgMap[req.template]} ${safeName} --no-interaction`
          : `composer create-project ${pkgMap[req.template]} ${safeName} --no-interaction`;
      await this.runShell(cmd, config.wwwRoot);
    } else if (req.template === 'tailwind-html') {
      fs.mkdirSync(projectPath, { recursive: true });
      fs.writeFileSync(
        path.join(projectPath, 'index.html'),
        `<!doctype html>\n<html lang="tr">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${safeName}</title>\n  <script src="https://cdn.tailwindcss.com"></script>\n</head>\n<body class="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">\n  <div class="text-center space-y-2">\n    <h1 class="text-3xl font-bold text-sky-400">${safeName}</h1>\n    <p class="text-slate-400">Created with LamasCanyon</p>\n  </div>\n</body>\n</html>\n`,
        'utf8'
      );
    } else if (req.template === 'wordpress') {
      const zipPath = path.join(tmpDir, `wordpress-${Date.now()}.zip`);
      const extractDir = path.join(tmpDir, `wp-${Date.now()}`);
      const res = await fetch('https://wordpress.org/latest.zip', {
        headers: { 'User-Agent': 'LamasCanyon/1.6' },
      });
      if (!res.ok || !res.body) {
        throw new Error(`WordPress indirilemedi (HTTP ${res.status})`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(zipPath, buf);
      fs.mkdirSync(extractDir, { recursive: true });
      const psCmd = `$ErrorActionPreference = 'Stop'; Expand-Archive -Path '${zipPath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`;
      await this.runShell(`powershell.exe -NoProfile -Command "${psCmd}"`, config.wwwRoot);
      const nestedWp = path.join(extractDir, 'wordpress');
      const sourceDir = fs.existsSync(nestedWp) ? nestedWp : extractDir;
      fs.cpSync(sourceDir, projectPath, { recursive: true });
      fs.rmSync(extractDir, { recursive: true, force: true });
      if (fs.existsSync(zipPath)) fs.rmSync(zipPath, { force: true });
    } else if (req.template === 'vite-react') {
      const node = this.binaryManager.getActiveBinary('nodejs');
      if (!node) throw new Error('Node.js kurulu değil. Önce Node.js ekleyin.');
      await this.runShell(
        `npm create -y vite@latest ${safeName} -- --template react-ts`,
        config.wwwRoot
      );
    } else if (req.template === 'node-express') {
      fs.mkdirSync(projectPath, { recursive: true });
      fs.writeFileSync(
        path.join(projectPath, 'package.json'),
        JSON.stringify(
          {
            name: safeName,
            version: '1.0.0',
            main: 'index.js',
            scripts: { start: 'node index.js' },
            dependencies: { express: '^4.21.0' },
          },
          null,
          2
        ),
        'utf8'
      );
      fs.writeFileSync(
        path.join(projectPath, 'index.js'),
        `const express = require('express');\nconst app = express();\napp.get('/', (_req, res) => res.send('Hello from ${safeName}!'));\napp.listen(3000, () => console.log('Running on http://localhost:3000'));\n`,
        'utf8'
      );
    } else if (req.template === 'python-flask') {
      fs.mkdirSync(projectPath, { recursive: true });
      fs.writeFileSync(
        path.join(projectPath, 'requirements.txt'),
        'flask>=3.0.0\n',
        'utf8'
      );
      fs.writeFileSync(
        path.join(projectPath, 'app.py'),
        `from flask import Flask\n\napp = Flask(__name__)\n\n@app.route('/')\ndef home():\n    return '<h1>Hello from ${safeName} (LamasCanyon Python Flask)!</h1>'\n\nif __name__ == '__main__':\n    app.run(host='127.0.0.1', port=5000, debug=True)\n`,
        'utf8'
      );
    }

    if (req.createDatabase) {
      try {
        await this.databaseManager.createDatabase(safeName);
        this.logManager.add('quickapp', 'info', `Created database: ${safeName}`);
      } catch (err) {
        this.logManager.add('quickapp', 'warn', `Database creation skipped: ${String(err)}`);
      }
    }

    if (config.autoVhost) {
      await this.vhostManager.syncAll(true);
    }

    const suffix = config.domainSuffix.startsWith('.') ? config.domainSuffix : `.${config.domainSuffix}`;
    return { projectPath, domain: `${safeName}${suffix}` };
  }
}
