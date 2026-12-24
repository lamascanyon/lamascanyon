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
      });

      child.stdout?.on('data', (d: Buffer) => this.logManager.add('quickapp', 'info', d.toString('utf8')));
      child.stderr?.on('data', (d: Buffer) => this.logManager.add('quickapp', 'warn', d.toString('utf8')));
      child.on('error', reject);
      child.on('exit', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Command failed with exit code ${code}`));
      });
    });
  }

  async createApp(req: QuickAppRequest): Promise<{ projectPath: string; domain: string }> {
    const config = this.configManager.get();
    const safeName = req.projectName.trim().replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
    if (!safeName) throw new Error('Invalid project name');

    const projectPath = path.join(config.wwwRoot, safeName);
    if (fs.existsSync(projectPath)) {
      throw new Error(`Project folder already exists: ${projectPath}`);
    }

    this.logManager.add('quickapp', 'info', `Creating ${req.template} project: ${safeName}`);

    if (req.template === 'blank') {
      fs.mkdirSync(projectPath, { recursive: true });
      fs.writeFileSync(
        path.join(projectPath, 'index.php'),
        `<?php\n// ${safeName} — Created by LocalForge\nphpinfo();\n`,
        'utf8'
      );
    } else if (req.template === 'laravel') {
      await this.runShell(`composer create-project laravel/laravel ${safeName}`, config.wwwRoot);
    } else if (req.template === 'wordpress') {
      const zipPath = path.join(config.etcRoot, 'tmp', 'wordpress-latest.zip');
      const extractDir = path.join(config.etcRoot, 'tmp', `wp-${Date.now()}`);
      await this.runShell(
        `powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://wordpress.org/latest.zip' -OutFile '${zipPath}'; Expand-Archive -Path '${zipPath}' -DestinationPath '${extractDir}' -Force"`,
        config.wwwRoot
      );
      fs.renameSync(path.join(extractDir, 'wordpress'), projectPath);
      fs.rmSync(extractDir, { recursive: true, force: true });
    } else if (req.template === 'vite-react') {
      await this.runShell(`npm create vite@latest ${safeName} -- --template react-ts`, config.wwwRoot);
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
      await this.vhostManager.syncAll(false);
    }

    const suffix = config.domainSuffix.startsWith('.') ? config.domainSuffix : `.${config.domainSuffix}`;
    return { projectPath, domain: `${safeName}${suffix}` };
  }
}
