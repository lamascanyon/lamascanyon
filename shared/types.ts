export type WebServerType = 'apache' | 'nginx' | 'iisexpress';

export type ServiceId =
  | 'apache'
  | 'nginx'
  | 'iisexpress'
  | 'php-cgi'
  | 'mysql'
  | 'postgresql'
  | 'mongodb'
  | 'redis'
  | 'memcached'
  | 'mailpit';

export type ServiceState = 'stopped' | 'starting' | 'running' | 'error';

export type BinaryCategory =
  | 'apache'
  | 'nginx'
  | 'iisexpress'
  | 'php'
  | 'mysql'
  | 'postgresql'
  | 'mongodb'
  | 'redis'
  | 'memcached'
  | 'mailpit'
  | 'nodejs'
  | 'python'
  | 'composer'
  | 'git'
  | 'heidisql'
  | 'ngrok'
  | 'cmder';

export interface ActiveVersions {
  apache: string;
  nginx: string;
  iisexpress: string;
  php: string;
  mysql: string;
  postgresql: string;
  mongodb: string;
  redis: string;
  memcached: string;
  mailpit: string;
  nodejs: string;
  python: string;
}

export interface ServicePorts {
  http: number;
  https: number;
  phpCgi: number;
  mysql: number;
  postgresql: number;
  mongodb: number;
  redis: number;
  memcached: number;
  mailpitSmtp: number;
  mailpitUi: number;
}

export interface EnabledServices {
  apache: boolean;
  nginx: boolean;
  iisexpress: boolean;
  mysql: boolean;
  postgresql: boolean;
  mongodb: boolean;
  redis: boolean;
  memcached: boolean;
  mailpit: boolean;
}

export type BackupFrequency = 'daily' | 'weekly' | 'monthly' | 'custom';

export interface BackupSchedule {
  enabled: boolean;
  frequency: BackupFrequency;
  time: string; // HH:mm
  daysOfWeek: number[]; // 0=Sun..6=Sat
  dayOfMonth: number; // 1..31
  intervalDays: number; // for custom interval
  backupDir: string;
  includeDatabases: boolean;
  includeWww: boolean;
  includeConfig: boolean;
  keepLast: number;
  lastBackupAt: number | null;
  lastBackupStatus: string | null;
}

export interface BackupFileInfo {
  name: string;
  path: string;
  sizeBytes: number;
  createdAt: number;
}

export interface AppConfig {
  binRoot: string;
  wwwRoot: string;
  dataRoot: string;
  etcRoot: string;
  webServer: WebServerType;
  domainSuffix: string;
  autoVhost: boolean;
  sslEnabled: boolean;
  runAtStartup: boolean;
  startMinimized: boolean;
  autoStartServices: boolean;
  minimizeToTray: boolean;
  onboardingCompleted?: boolean;
  enabledServices: EnabledServices;
  activeVersions: ActiveVersions;
  ports: ServicePorts;
  backupSchedule: BackupSchedule;
}

export interface BinaryVersion {
  id: string;
  category: BinaryCategory;
  name: string;
  version: string;
  dirPath: string;
  exePath: string;
}

export interface ServiceInfo {
  id: ServiceId;
  name: string;
  status: ServiceState;
  pid: number | null;
  port: number;
  portBusyByOther: boolean;
  portOwner?: { pid: number; name: string } | null;
  version: string;
  startedAt: number | null;
  lastError: string | null;
}

export interface VirtualHost {
  name: string;
  domain: string;
  rootPath: string;
  documentRoot: string;
  framework: string;
  sslEnabled: boolean;
  inHosts: boolean;
  hasApacheConf: boolean;
  hasNginxConf: boolean;
}

export interface PhpExtension {
  name: string;
  enabled: boolean;
  isZend: boolean;
}

export interface PhpIniSettings {
  memoryLimit: string;
  uploadMaxFilesize: string;
  postMaxSize: string;
  maxExecutionTime: string;
  displayErrors: boolean;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  source: string;
  level: 'info' | 'warn' | 'error';
  message: string;
}

export interface TunnelInfo {
  domain: string;
  port: number;
  publicUrl: string | null;
  status: 'stopped' | 'starting' | 'running' | 'error';
  error?: string;
}

export interface QuickAppRequest {
  projectName: string;
  template:
    | 'blank'
    | 'laravel'
    | 'wordpress'
    | 'symfony'
    | 'codeigniter'
    | 'tailwind-html'
    | 'vite-react'
    | 'node-express'
    | 'python-flask'
    | 'aspx'
    | 'dotnet-core';
  createDatabase: boolean;
}

export interface PhpReleaseOption {
  version: string;
  variant: 'nts' | 'ts';
  arch: 'x64';
  filename: string;
  url: string;
  installed: boolean;
}

export interface ToolPackageOption {
  id: 'composer' | 'adminer' | 'phpmyadmin' | 'phpmyadmin6' | 'apache' | 'nginx' | 'iisexpress' | 'mysql' | 'redis' | 'mailpit' | 'postgresql' | 'mongodb' | 'cmder';
  name: string;
  description: string;
  version: string;
  installed: boolean;
}

export interface UpdateCheckResult {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  releaseUrl: string;
  downloadUrl: string | null;
  releaseNotes: string;
  error?: string;
}

export interface AnnouncementInfo {
  id: string;
  active: boolean;
  level: 'info' | 'warning' | 'critical';
  minAffectedVersion?: string;
  maxAffectedVersion?: string;
  title: Record<string, string>;
  message: Record<string, string>;
  actionLabel?: Record<string, string>;
  actionUrl?: string;
}

export interface MailpitMessage {
  ID: string;
  From: { Name: string; Address: string };
  To: Array<{ Name: string; Address: string }>;
  Subject: string;
  Created: string;
  Size: number;
  Read: boolean;
  Snippet: string;
}

export interface SystemProcessStat {
  pid: number;
  name: string;
  category: 'app' | 'service';
  serviceId?: ServiceId | 'ngrok';
  role: string;
  memoryMb: number;
  cpuSeconds: number;
  cpuPercent: number;
}

export interface SystemResourceReport {
  timestamp: number;
  system: {
    totalMemMb: number;
    freeMemMb: number;
    usedMemMb: number;
    cpuCount: number;
    cpuModel: string;
    uptimeSec: number;
  };
  appTotalMemMb: number;
  appTotalCpuPercent: number;
  processes: SystemProcessStat[];
}

export interface ReplicaSource {
  id: string;
  name: string;
  thumbnailDataUrl: string;
  isScreen: boolean;
}

export interface ReplicaOpenOptions {
  sourceId: string;
  title: string;
  width?: number;
  height?: number;
  opacity?: number;
  alwaysOnTop?: boolean;
}
