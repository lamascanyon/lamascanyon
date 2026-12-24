import { spawn, exec, type ChildProcess } from 'node:child_process';
import type { TunnelInfo } from '../../shared/types';
import type { BinaryManager } from './BinaryManager';
import type { LogManager } from './LogManager';

export class TunnelManager {
  private proc: ChildProcess | null = null;
  private info: TunnelInfo = {
    domain: 'localhost',
    port: 80,
    publicUrl: null,
    status: 'stopped',
  };

  constructor(
    private binaryManager: BinaryManager,
    private logManager: LogManager
  ) {}

  getStatus(): TunnelInfo {
    return { ...this.info };
  }

  async start(port: number, domain: string): Promise<TunnelInfo> {
    if (this.proc) await this.stop();

    const ngrok = this.binaryManager.getActiveBinary('ngrok');
    if (!ngrok) {
      throw new Error('ngrok.exe not found in binRoot/ngrok');
    }

    this.info = { domain, port, publicUrl: null, status: 'starting' };
    const args = ['http', `--host-header=${domain}`, String(port)];
    const child = spawn(ngrok.exePath, args, {
      cwd: ngrok.dirPath,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    this.proc = child;
    child.on('exit', () => {
      this.proc = null;
      if (this.info.status !== 'error') {
        this.info.status = 'stopped';
        this.info.publicUrl = null;
      }
    });

    // Poll ngrok local API for the public URL
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 400));
      try {
        const res = await fetch('http://127.0.0.1:4040/api/tunnels');
        if (res.ok) {
          const data = (await res.json()) as { tunnels?: Array<{ public_url: string }> };
          const url = data.tunnels?.[0]?.public_url;
          if (url) {
            this.info.status = 'running';
            this.info.publicUrl = url;
            this.logManager.add('tunnel', 'info', `Tunnel active: ${url} -> ${domain}:${port}`);
            return this.getStatus();
          }
        }
      } catch {
        // retry
      }
    }

    this.info.status = 'error';
    this.info.error = 'Ngrok started but public URL did not appear (check ngrok authtoken).';
    return this.getStatus();
  }

  async stop(): Promise<void> {
    if (this.proc?.pid) {
      const pid = this.proc.pid;
      await new Promise<void>((resolve) => {
        exec(`taskkill /F /T /PID ${pid}`, () => resolve());
      });
    }
    this.proc = null;
    this.info = { domain: 'localhost', port: 80, publicUrl: null, status: 'stopped' };
  }
}
