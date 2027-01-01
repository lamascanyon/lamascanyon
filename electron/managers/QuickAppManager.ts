import { execFile, spawn } from 'node:child_process';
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
      CI: 'true',
      COMPOSER_NO_INTERACTION: '1',
      COMPOSER_ALLOW_SUPERUSER: '1',
      PATH: `${paths.join(';')};${process.env.PATH ?? ''}`,
    };
  }

  private expandZip(zipPath: string, destDir: string): Promise<void> {
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    const psCmd = `$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'; Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${destDir.replace(/'/g, "''")}' -Force`;
    return new Promise((resolve, reject) => {
      execFile('powershell.exe', ['-NoProfile', '-Command', psCmd], { windowsHide: true }, (err, _s, stderr) => {
        if (err) reject(new Error(stderr || err.message));
        else resolve();
      });
    });
  }

  private async ensureComposerPhar(binRoot: string): Promise<string> {
    const composerBin = this.binaryManager.getActiveBinary('composer');
    const candidates = [
      composerBin ? path.join(composerBin.dirPath, 'composer.phar') : '',
      path.join(binRoot, 'composer', 'composer.phar'),
    ].filter(Boolean);
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
    const dir = path.join(binRoot, 'composer');
    fs.mkdirSync(dir, { recursive: true });
    const pharPath = path.join(dir, 'composer.phar');
    const res = await fetch('https://getcomposer.org/composer-stable.phar', { redirect: 'follow' });
    if (!res.ok) throw new Error(`Composer indirilemedi (HTTP ${res.status})`);
    fs.writeFileSync(pharPath, Buffer.from(await res.arrayBuffer()));
    fs.writeFileSync(path.join(dir, 'composer.bat'), '@php "%~dp0composer.phar" %*\r\n', 'utf8');
    return pharPath;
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

    try {
      if (req.template === 'blank') {
        fs.mkdirSync(projectPath, { recursive: true });
        fs.writeFileSync(
          path.join(projectPath, 'index.php'),
          `<?php\n// ${safeName} — Created by LamasCanyon\nphpinfo();\n`,
          'utf8'
        );
      } else if (req.template === 'laravel' || req.template === 'symfony' || req.template === 'codeigniter') {
        const php = this.binaryManager.getActiveBinary('php');
        if (!php) throw new Error('PHP kurulu değil. Önce PHP & Paketler sekmesinden PHP kurun.');
        const composerPhar = await this.ensureComposerPhar(config.binRoot);
        const phpIni = path.join(php.dirPath, 'php.ini');
        const iniFlag = fs.existsSync(phpIni) ? `-c "${phpIni}" ` : '';
        const pkgMap = {
          laravel: 'laravel/laravel',
          symfony: 'symfony/skeleton',
          codeigniter: 'codeigniter4/appstarter',
        } as const;
        const cmd = `"${php.exePath}" ${iniFlag}"${composerPhar}" create-project ${pkgMap[req.template]} ${safeName} --no-interaction --prefer-dist`;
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
        try {
          const res = await fetch('https://wordpress.org/latest.zip', {
            redirect: 'follow',
            headers: { 'User-Agent': 'LamasCanyon/1.8' },
          });
          if (!res.ok || !res.body) {
            throw new Error(`WordPress indirilemedi (HTTP ${res.status})`);
          }
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length < 1024 * 100) {
            throw new Error('İndirilen WordPress arşivi bozuk veya eksik.');
          }
          fs.writeFileSync(zipPath, buf);
          await this.expandZip(zipPath, extractDir);
          const nestedWp = path.join(extractDir, 'wordpress');
          const sourceDir = fs.existsSync(nestedWp) ? nestedWp : extractDir;
          fs.cpSync(sourceDir, projectPath, { recursive: true });

          const wpSample = path.join(projectPath, 'wp-config-sample.php');
          const wpConf = path.join(projectPath, 'wp-config.php');
          if (req.createDatabase && fs.existsSync(wpSample) && !fs.existsSync(wpConf)) {
            const dbSafe = safeName.replace(/[^a-zA-Z0-9_]/g, '_');
            let wp = fs.readFileSync(wpSample, 'utf8');
            wp = wp
              .replace("'database_name_here'", `'${dbSafe}'`)
              .replace("'username_here'", "'root'")
              .replace("'password_here'", "''")
              .replace("'localhost'", `'127.0.0.1:${config.ports.mysql}'`);
            fs.writeFileSync(wpConf, wp, 'utf8');
          }
        } finally {
          fs.rmSync(extractDir, { recursive: true, force: true });
          fs.rmSync(zipPath, { force: true });
        }
      } else if (req.template === 'vite-react') {
        const node = this.binaryManager.getActiveBinary('nodejs');
        if (!node) throw new Error('Node.js kurulu değil. Önce Node.js ekleyin.');
        await this.runShell(
          `npm create -y vite@latest ${safeName} -- --template react-ts`,
          config.wwwRoot
        );
        await this.runShell('npm install', projectPath);
      } else if (req.template === 'node-express') {
        const node = this.binaryManager.getActiveBinary('nodejs');
        if (!node) throw new Error('Node.js kurulu değil. Önce Node.js ekleyin.');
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
        await this.runShell('npm install', projectPath);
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
        const py = this.binaryManager.getActiveBinary('python');
        if (py) {
          await this.runShell(`"${py.exePath}" -m venv .venv`, projectPath);
          await this.runShell('".venv\\Scripts\\pip.exe" install -r requirements.txt', projectPath);
        }
      } else if (req.template === 'aspx') {
        fs.mkdirSync(projectPath, { recursive: true });
        fs.writeFileSync(
          path.join(projectPath, 'web.config'),
          `<?xml version="1.0" encoding="utf-8"?>\n<configuration>\n  <system.web>\n    <compilation debug="true" targetFramework="4.8" />\n    <customErrors mode="Off" />\n  </system.web>\n</configuration>\n`,
          'utf8'
        );
        fs.writeFileSync(
          path.join(projectPath, 'Default.aspx'),
          `\uFEFF<%@ Page Language="C#" CodePage="65001" ResponseEncoding="utf-8" %>\n<!DOCTYPE html>\n<html lang="tr">\n<head>\n  <meta charset="utf-8" />\n  <title>${safeName} — ASP.NET (.aspx)</title>\n  <style>body{font-family:Segoe UI,sans-serif;background:#0d1624;color:#e6edf5;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}.box{background:#172538;border:1px solid #2b4463;border-radius:12px;padding:28px;max-width:520px}</style>\n</head>\n<body>\n  <div class="box">\n    <h1 style="color:#ebd47a;margin-top:0">${safeName} (ASP.NET .aspx)</h1>\n    <p>LamasCanyon IIS Express üzerinde çalışıyor.</p>\n    <p>Sunucu Zamanı: <strong><%= DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") %></strong></p>\n    <p>.NET CLR: <strong><%= Environment.Version %></strong></p>\n  </div>\n</body>\n</html>\n`,
          'utf8'
        );
      } else if (req.template === 'dotnet-core') {
        fs.mkdirSync(projectPath, { recursive: true });
        try {
          await this.runShell('dotnet new web --no-restore', projectPath);
        } catch {
          fs.writeFileSync(
            path.join(projectPath, `${safeName}.csproj`),
            `<Project Sdk="Microsoft.NET.Sdk.Web">\n  <PropertyGroup>\n    <TargetFramework>net8.0</TargetFramework>\n    <Nullable>enable</Nullable>\n    <ImplicitUsings>enable</ImplicitUsings>\n  </PropertyGroup>\n</Project>\n`,
            'utf8'
          );
          fs.writeFileSync(
            path.join(projectPath, 'Program.cs'),
            `var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\napp.MapGet("/", () => "Hello from ${safeName} (.NET Core on LamasCanyon)!");\napp.Run();\n`,
            'utf8'
          );
        }
      }
    } catch (err) {
      if (fs.existsSync(projectPath)) {
        fs.rmSync(projectPath, { recursive: true, force: true });
      }
      throw err;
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
