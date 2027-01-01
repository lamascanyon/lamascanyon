import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { BinaryManager } from './BinaryManager';
import type { ConfigManager } from './ConfigManager';
import type { LogManager } from './LogManager';

export class SslManager {
  constructor(
    private configManager: ConfigManager,
    private binaryManager: BinaryManager,
    private logManager: LogManager
  ) {}

  findOpenSsl(): string | null {
    const apache = this.binaryManager.getActiveBinary('apache');
    const git = this.binaryManager.getActiveBinary('git');
    const candidates = [
      apache ? path.join(apache.dirPath, 'bin', 'openssl.exe') : '',
      git ? path.join(git.dirPath, 'usr', 'bin', 'openssl.exe') : '',
      git ? path.join(git.dirPath, 'mingw64', 'bin', 'openssl.exe') : '',
      'C:\\Program Files\\Git\\usr\\bin\\openssl.exe',
      'openssl',
    ].filter(Boolean);

    for (const c of candidates) {
      if (c !== 'openssl' && !fs.existsSync(c)) continue;
      try {
        execFileSync(c, ['version'], {
          cwd: c !== 'openssl' ? path.dirname(c) : undefined,
          windowsHide: true,
          timeout: 3000,
          stdio: 'ignore',
        });
        return c;
      } catch {
        // Candidate failed to execute (e.g., missing DLL / entrypoint error), try next
      }
    }
    return null;
  }

  private runOpenSsl(args: string[]): Promise<void> {
    const openssl = this.findOpenSsl();
    if (!openssl) {
      return Promise.reject(new Error('Çalışan openssl.exe bulunamadı (Git for Windows veya OpenSSL kurulu olmalı)'));
    }
    const apache = this.binaryManager.getActiveBinary('apache');
    const isApacheOpenSsl = apache && openssl.toLowerCase().startsWith(apache.dirPath.toLowerCase());
    const opensslCnf = apache ? path.join(apache.dirPath, 'conf', 'openssl.cnf') : '';
    const env = { ...process.env };
    if (isApacheOpenSsl && opensslCnf && fs.existsSync(opensslCnf)) {
      env.OPENSSL_CONF = opensslCnf;
    }

    return new Promise((resolve, reject) => {
      execFile(
        openssl,
        args,
        {
          env,
          cwd: openssl !== 'openssl' ? path.dirname(openssl) : undefined,
          windowsHide: true,
        },
        (err, _stdout, stderr) => {
          if (err) {
            reject(new Error(stderr || err.message));
            return;
          }
          resolve();
        }
      );
    });
  }

  async ensureRootCA(): Promise<{ caCert: string; caKey: string }> {
    const sslDir = path.join(this.configManager.get().etcRoot, 'ssl');
    if (!fs.existsSync(sslDir)) {
      fs.mkdirSync(sslDir, { recursive: true });
    }
    const caKey = path.join(sslDir, 'localforge-ca.key');
    const caCert = path.join(sslDir, 'localforge-ca.crt');

    if (fs.existsSync(caKey) && fs.existsSync(caCert)) {
      return { caCert, caKey };
    }

    await this.runOpenSsl(['genrsa', '-out', caKey, '2048']);
    await this.runOpenSsl([
      'req',
      '-x509',
      '-new',
      '-nodes',
      '-key',
      caKey,
      '-sha256',
      '-days',
      '3650',
      '-subj',
      '/C=TR/ST=Mersin/L=Erdemli/O=LamasCanyon/CN=LamasCanyon Root CA',
      '-addext',
      'basicConstraints=critical,CA:TRUE',
      '-addext',
      'keyUsage=critical,keyCertSign,cRLSign',
      '-out',
      caCert,
    ]);
    this.logManager.add('ssl', 'info', 'Generated LamasCanyon Root CA');
    return { caCert, caKey };
  }

  async ensureDomainCert(domain: string): Promise<{ certPath: string; keyPath: string }> {
    const sslDir = path.join(this.configManager.get().etcRoot, 'ssl');
    const safeName = domain.replace(/[^a-zA-Z0-9.-]/g, '_');
    const keyPath = path.join(sslDir, `${safeName}.key`);
    const csrPath = path.join(sslDir, `${safeName}.csr`);
    const certPath = path.join(sslDir, `${safeName}.crt`);
    const extPath = path.join(sslDir, `${safeName}.ext`);

    if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
      return { certPath, keyPath };
    }

    const { caCert, caKey } = await this.ensureRootCA();

    await this.runOpenSsl(['genrsa', '-out', keyPath, '2048']);
    await this.runOpenSsl([
      'req',
      '-new',
      '-key',
      keyPath,
      '-subj',
      `/C=TR/ST=Local/L=Local/O=LocalForge/CN=${domain}`,
      '-out',
      csrPath,
    ]);

    const extraSan =
      domain === 'localhost'
        ? `DNS.3 = *.test\nIP.1 = 127.0.0.1\nIP.2 = ::1\n`
        : '';
    const extContent = `authorityKeyIdentifier=keyid,issuer
basicConstraints=CA:FALSE
keyUsage = digitalSignature, nonRepudiation, keyEncipherment, dataEncipherment
subjectAltName = @alt_names

[alt_names]
DNS.1 = ${domain}
DNS.2 = *.${domain}
${extraSan}`;
    fs.writeFileSync(extPath, extContent, 'utf8');

    await this.runOpenSsl([
      'x509',
      '-req',
      '-in',
      csrPath,
      '-CA',
      caCert,
      '-CAkey',
      caKey,
      '-CAcreateserial',
      '-out',
      certPath,
      '-days',
      '825',
      '-sha256',
      '-extfile',
      extPath,
    ]);

    if (fs.existsSync(csrPath)) fs.unlinkSync(csrPath);
    if (fs.existsSync(extPath)) fs.unlinkSync(extPath);
    this.logManager.add('ssl', 'info', `Generated SSL certificate for ${domain}`);
    return { certPath, keyPath };
  }

  async ensureDefaultLocalhostCert(): Promise<void> {
    const sslDir = path.join(this.configManager.get().etcRoot, 'ssl');
    const targetCert = path.join(sslDir, 'localforge.crt');
    const targetKey = path.join(sslDir, 'localforge.key');
    if (fs.existsSync(targetCert) && fs.existsSync(targetKey)) return;

    const { certPath, keyPath } = await this.ensureDomainCert('localhost');
    fs.copyFileSync(certPath, targetCert);
    fs.copyFileSync(keyPath, targetKey);
  }

  async trustRootCA(): Promise<string> {
    const { caCert } = await this.ensureRootCA();
    return new Promise((resolve, reject) => {
      execFile('certutil', ['-addstore', '-user', 'Root', caCert], { windowsHide: true }, (err, stdout, stderr) => {
        if (err) {
          reject(new Error(stderr || err.message));
          return;
        }
        this.logManager.add('ssl', 'info', 'Trusted LocalForge Root CA in Current User store');
        resolve(stdout || 'Root CA trusted');
      });
    });
  }
}
