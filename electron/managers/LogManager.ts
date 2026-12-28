import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import type { LogEntry } from '../../shared/types';

export class LogManager extends EventEmitter {
  private entries: LogEntry[] = [];
  private maxEntries = 300;
  private counter = 0;

  add(source: string, level: 'info' | 'warn' | 'error', message: string): void {
    const trimmed = message.trim();
    if (!trimmed) return;
    const entry: LogEntry = {
      id: `${Date.now()}-${++this.counter}`,
      timestamp: new Date().toISOString(),
      source,
      level,
      message: trimmed,
    };
    this.entries.push(entry);
    if (this.entries.length > this.maxEntries) {
      this.entries.shift();
    }
    this.emit('log', entry);
  }

  getAll(): LogEntry[] {
    return [...this.entries];
  }

  clear(): void {
    this.entries = [];
  }

  readFileTail(filePath: string, maxLines = 150): string {
    try {
      if (!fs.existsSync(filePath)) return '';
      const stat = fs.statSync(filePath);
      const maxBytes = 131072; // 128 KB max read to prevent RAM spikes on huge logs
      if (stat.size <= maxBytes) {
        const content = fs.readFileSync(filePath, 'utf8');
        return content.split(/\r?\n/).slice(-maxLines).join('\n');
      }
      const fd = fs.openSync(filePath, 'r');
      try {
        const buf = Buffer.allocUnsafe(maxBytes);
        fs.readSync(fd, buf, 0, maxBytes, stat.size - maxBytes);
        return buf.toString('utf8').split(/\r?\n/).slice(-maxLines).join('\n');
      } finally {
        fs.closeSync(fd);
      }
    } catch {
      return '';
    }
  }

  listLogFiles(etcRoot: string): Array<{ name: string; path: string; size: number }> {
    const logsDir = path.join(etcRoot, 'logs');
    if (!fs.existsSync(logsDir)) return [];
    try {
      return fs
        .readdirSync(logsDir)
        .filter((f) => f.endsWith('.log') || f.endsWith('.err') || f.endsWith('.txt'))
        .map((name) => {
          const full = path.join(logsDir, name);
          const stat = fs.statSync(full);
          return { name, path: full, size: stat.size };
        });
    } catch {
      return [];
    }
  }
}
