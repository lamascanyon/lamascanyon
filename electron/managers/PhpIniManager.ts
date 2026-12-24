import fs from 'node:fs';
import path from 'node:path';
import type { PhpExtension, PhpIniSettings } from '../../shared/types';
import type { BinaryManager } from './BinaryManager';

export class PhpIniManager {
  constructor(private binaryManager: BinaryManager) {}

  getPhpIniPath(): string | null {
    const php = this.binaryManager.getActiveBinary('php');
    if (!php) return null;
    const iniPath = path.join(php.dirPath, 'php.ini');
    if (!fs.existsSync(iniPath)) {
      const devIni = path.join(php.dirPath, 'php.ini-development');
      if (fs.existsSync(devIni)) {
        fs.copyFileSync(devIni, iniPath);
      } else {
        return null;
      }
    }
    return iniPath;
  }

  getExtensions(): PhpExtension[] {
    const iniPath = this.getPhpIniPath();
    if (!iniPath) return [];
    const lines = fs.readFileSync(iniPath, 'utf8').split(/\r?\n/);
    const map = new Map<string, PhpExtension>();

    for (const line of lines) {
      const match = line.match(/^\s*(;?)\s*(zend_extension|extension)\s*=\s*"?([^"\s;#]+)"?/i);
      if (!match) continue;
      const disabled = match[1] === ';';
      const isZend = match[2].toLowerCase() === 'zend_extension';
      let name = match[3].replace(/^php_/, '').replace(/\.dll$/i, '');
      if (!name || name.includes('/') || name.includes('\\')) {
        name = path.basename(match[3], path.extname(match[3])).replace(/^php_/, '');
      }
      if (!map.has(name)) {
        map.set(name, { name, enabled: !disabled, isZend });
      } else if (!disabled) {
        map.set(name, { name, enabled: true, isZend });
      }
    }

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  toggleExtension(extName: string, enable: boolean): boolean {
    const iniPath = this.getPhpIniPath();
    if (!iniPath) return false;
    const lines = fs.readFileSync(iniPath, 'utf8').split(/\r?\n/);
    let updated = false;

    const out = lines.map((line) => {
      const match = line.match(/^(\s*;?\s*)(zend_extension|extension)(\s*=\s*"?)([^"\s;#]+)("?.*)$/i);
      if (!match) return line;
      const rawName = path.basename(match[4], path.extname(match[4])).replace(/^php_/, '');
      if (rawName.toLowerCase() !== extName.toLowerCase()) return line;
      updated = true;
      const prefix = enable ? '' : ';';
      return `${prefix}${match[2]}${match[3]}${match[4]}${match[5]}`;
    });

    if (updated) {
      fs.writeFileSync(iniPath, out.join('\n'), 'utf8');
    }
    return updated;
  }

  getSettings(): PhpIniSettings {
    const defaults: PhpIniSettings = {
      memoryLimit: '512M',
      uploadMaxFilesize: '64M',
      postMaxSize: '64M',
      maxExecutionTime: '60',
      displayErrors: true,
    };
    const iniPath = this.getPhpIniPath();
    if (!iniPath) return defaults;

    const content = fs.readFileSync(iniPath, 'utf8');
    const getVal = (key: string): string | null => {
      const m = content.match(new RegExp(`^\\s*${key}\\s*=\\s*([^\\r\\n;#]+)`, 'mi'));
      return m ? m[1].trim() : null;
    };

    return {
      memoryLimit: getVal('memory_limit') ?? defaults.memoryLimit,
      uploadMaxFilesize: getVal('upload_max_filesize') ?? defaults.uploadMaxFilesize,
      postMaxSize: getVal('post_max_size') ?? defaults.postMaxSize,
      maxExecutionTime: getVal('max_execution_time') ?? defaults.maxExecutionTime,
      displayErrors: (getVal('display_errors') ?? 'On').toLowerCase() !== 'off',
    };
  }

  updateSettings(settings: PhpIniSettings): boolean {
    const iniPath = this.getPhpIniPath();
    if (!iniPath) return false;
    let content = fs.readFileSync(iniPath, 'utf8');

    const setVal = (key: string, value: string) => {
      const regex = new RegExp(`^\\s*;?\\s*${key}\\s*=.*$`, 'mi');
      if (regex.test(content)) {
        content = content.replace(regex, `${key} = ${value}`);
      } else {
        content += `\n${key} = ${value}`;
      }
    };

    setVal('memory_limit', settings.memoryLimit);
    setVal('upload_max_filesize', settings.uploadMaxFilesize);
    setVal('post_max_size', settings.postMaxSize);
    setVal('max_execution_time', settings.maxExecutionTime);
    setVal('display_errors', settings.displayErrors ? 'On' : 'Off');

    fs.writeFileSync(iniPath, content, 'utf8');
    return true;
  }

  getXdebugStatus(): { available: boolean; enabled: boolean } {
    const php = this.binaryManager.getActiveBinary('php');
    const iniPath = this.getPhpIniPath();
    if (!php || !iniPath) return { available: false, enabled: false };

    const extDir = path.join(php.dirPath, 'ext');
    const hasDll =
      fs.existsSync(path.join(extDir, 'php_xdebug.dll')) ||
      fs.existsSync(path.join(extDir, 'xdebug.dll'));

    const content = fs.readFileSync(iniPath, 'utf8');
    const enabled = /^\s*zend_extension\s*=.*xdebug/mi.test(content);
    return { available: hasDll || /xdebug/i.test(content), enabled };
  }

  toggleXdebug(enable: boolean): boolean {
    const iniPath = this.getPhpIniPath();
    if (!iniPath) return false;
    let content = fs.readFileSync(iniPath, 'utf8');

    if (/^\s*;?\s*zend_extension\s*=.*xdebug.*$/mi.test(content)) {
      content = content.replace(
        /^(\s*);?(\s*zend_extension\s*=.*xdebug.*)$/gmi,
        enable ? '$1$2' : ';$2'
      );
    } else if (enable) {
      content += `\n[xdebug]\nzend_extension=xdebug\nxdebug.mode=debug\nxdebug.client_port=9003\nxdebug.start_with_request=yes\n`;
    }

    if (enable && !/xdebug\.mode\s*=/mi.test(content)) {
      content += `\nxdebug.mode=debug\nxdebug.client_port=9003\nxdebug.start_with_request=yes\n`;
    }

    fs.writeFileSync(iniPath, content, 'utf8');
    return true;
  }
}
