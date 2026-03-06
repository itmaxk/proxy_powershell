import * as ProxyChain from 'proxy-chain';
import type { ProxyConfig, ProxyStatus } from '../shared/types';

let server: ProxyChain.Server | null = null;
let localPort: number | null = null;

function buildUpstreamUrl(config: ProxyConfig): string {
  const { type, host, port, username, password } = config;
  const proto = type === 'socks5' ? 'socks5' : 'http';
  if (username && password) {
    const u = encodeURIComponent(username);
    const p = encodeURIComponent(password);
    return `${proto}://${u}:${p}@${host}:${port}`;
  }
  return `${proto}://${host}:${port}`;
}

export async function startProxy(config: ProxyConfig): Promise<ProxyStatus> {
  await stopProxy();

  const upstreamUrl = buildUpstreamUrl(config);

  server = new ProxyChain.Server({
    port: 0,
    host: '127.0.0.1',
    prepareRequestFunction: () => ({
      upstreamProxyUrl: upstreamUrl,
    }),
  });

  await server.listen();
  localPort = server.port;

  return { running: true, localPort };
}

export async function stopProxy(): Promise<void> {
  if (server) {
    await server.close(true);
    server = null;
    localPort = null;
  }
}

export function getProxyStatus(): ProxyStatus {
  return {
    running: server !== null,
    localPort,
  };
}

export function getLocalProxyUrl(): string | null {
  if (!localPort) return null;
  return `http://127.0.0.1:${localPort}`;
}
