export type ProxyType = 'http' | 'https' | 'socks5';

export interface ProxyProfile {
  id: number;
  name: string;
  type: ProxyType;
  host: string;
  port: number;
  username?: string;
  password?: string;
  lastUsedAt: number;
}

export interface ProxyConfig {
  type: ProxyType;
  host: string;
  port: number;
  username?: string;
  password?: string;
}

export interface ProxyStatus {
  running: boolean;
  localPort: number | null;
  error?: string;
}

export interface TerminalSize {
  cols: number;
  rows: number;
}

export interface IpCheckResult {
  directIp: string;
  proxyIp: string | null;
}
