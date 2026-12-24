import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { BinaryManager } from './BinaryManager';
import type { ConfigManager } from './ConfigManager';

export class DatabaseManager {
  constructor(
    private configManager: ConfigManager,
    private binaryManager: BinaryManager
  ) {}

  private getMysqlCliPath(): string | null {
    const mysql = this.binaryManager.getActiveBinary('mysql');
    if (!mysql) return null;
    const cli = path.join(mysql.dirPath, 'bin', 'mysql.exe');
    return fs.existsSync(cli) ? cli : null;
  }

  runQuery(sql: string, database?: string): Promise<string> {
    const cli = this.getMysqlCliPath();
    if (!cli) {
      return Promise.reject(new Error('mysql.exe not found in active MySQL binary.'));
    }
    const { ports } = this.configManager.get();
    const args = ['-h', '127.0.0.1', '-P', String(ports.mysql), '-u', 'root', '-e', sql];
    if (database) args.push(database);

    return new Promise((resolve, reject) => {
      execFile(cli, args, { windowsHide: true }, (err, stdout, stderr) => {
        if (err) {
          reject(new Error(stderr || err.message));
          return;
        }
        resolve(stdout);
      });
    });
  }

  async listDatabases(): Promise<string[]> {
    const out = await this.runQuery('SHOW DATABASES;');
    return out
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && l !== 'Database');
  }

  async createDatabase(name: string): Promise<void> {
    const safe = name.replace(/[^a-zA-Z0-9_]/g, '_');
    await this.runQuery(`CREATE DATABASE IF NOT EXISTS \`${safe}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  }

  async dropDatabase(name: string): Promise<void> {
    const protectedDbs = new Set(['information_schema', 'mysql', 'performance_schema', 'sys']);
    if (protectedDbs.has(name.toLowerCase())) {
      throw new Error(`Cannot drop system database: ${name}`);
    }
    const safe = name.replace(/[^a-zA-Z0-9_]/g, '_');
    await this.runQuery(`DROP DATABASE IF EXISTS \`${safe}\`;`);
  }

  openHeidiSql(): boolean {
    const heidi = this.binaryManager.getActiveBinary('heidisql');
    if (!heidi) return false;
    spawn(heidi.exePath, [], { detached: true, stdio: 'ignore' }).unref();
    return true;
  }

  exportDatabase(name: string, outputPath: string): Promise<void> {
    const mysql = this.binaryManager.getActiveBinary('mysql');
    if (!mysql) return Promise.reject(new Error('MySQL binary not found.'));
    const dumpExe = path.join(mysql.dirPath, 'bin', 'mysqldump.exe');
    if (!fs.existsSync(dumpExe)) return Promise.reject(new Error('mysqldump.exe not found.'));

    const { ports } = this.configManager.get();
    const safe = name.replace(/[^a-zA-Z0-9_]/g, '_');

    return new Promise((resolve, reject) => {
      const child = spawn(
        dumpExe,
        ['-h', '127.0.0.1', '-P', String(ports.mysql), '-u', 'root', '--routines', '--events', safe],
        { windowsHide: true }
      );
      const out = fs.createWriteStream(outputPath, { encoding: 'utf8' });
      let stderr = '';
      child.stdout.pipe(out);
      child.stderr.on('data', (d: Buffer) => (stderr += d.toString('utf8')));
      child.on('error', reject);
      child.on('close', (code) => {
        out.end();
        if (code === 0) resolve();
        else reject(new Error(stderr || `mysqldump exited with code ${code}`));
      });
    });
  }

  importDatabase(name: string, sqlPath: string): Promise<void> {
    const cli = this.getMysqlCliPath();
    if (!cli) return Promise.reject(new Error('mysql.exe not found.'));
    if (!fs.existsSync(sqlPath)) return Promise.reject(new Error('SQL file not found.'));

    const { ports } = this.configManager.get();
    const safe = name.replace(/[^a-zA-Z0-9_]/g, '_');

    return new Promise((resolve, reject) => {
      const child = spawn(
        cli,
        ['-h', '127.0.0.1', '-P', String(ports.mysql), '-u', 'root', safe],
        { windowsHide: true }
      );
      let stderr = '';
      child.stderr.on('data', (d: Buffer) => (stderr += d.toString('utf8')));
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(stderr || `mysql import exited with code ${code}`));
      });
      fs.createReadStream(sqlPath).pipe(child.stdin);
    });
  }
}
