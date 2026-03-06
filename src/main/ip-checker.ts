import http from 'http';
import https from 'https';
import tls from 'tls';
import type { IpCheckResult } from '../shared/types';
import { getLocalProxyUrl } from './proxy-manager';

const IP_API_URL = 'https://api.ipify.org?format=json';
const IP_API_HOST = 'api.ipify.org';
const TIMEOUT = 8000;

function fetchDirect(): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = https.get(IP_API_URL, { timeout: TIMEOUT }, (res) => {
      let data = '';
      res.on('data', (chunk: string) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data).ip);
        } catch {
          reject(new Error('Invalid response'));
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

function fetchViaProxy(proxyUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const proxy = new URL(proxyUrl);

    const connectReq = http.request({
      host: proxy.hostname,
      port: Number(proxy.port),
      method: 'CONNECT',
      path: `${IP_API_HOST}:443`,
      timeout: TIMEOUT,
    });

    connectReq.on('connect', (_res, socket) => {
      const tlsSocket = tls.connect({
        host: IP_API_HOST,
        servername: IP_API_HOST,
        socket,
      }, () => {
        const reqData = `GET /?format=json HTTP/1.1\r\nHost: ${IP_API_HOST}\r\nConnection: close\r\n\r\n`;
        tlsSocket.write(reqData);

        let rawData = '';
        tlsSocket.on('data', (chunk: Buffer) => (rawData += chunk.toString()));
        tlsSocket.on('end', () => {
          try {
            const body = rawData.split('\r\n\r\n').slice(1).join('\r\n\r\n');
            resolve(JSON.parse(body).ip);
          } catch {
            reject(new Error('Invalid response'));
          }
        });
      });

      tlsSocket.on('error', reject);
      tlsSocket.setTimeout(TIMEOUT, () => { tlsSocket.destroy(); reject(new Error('Timeout')); });
    });

    connectReq.on('error', reject);
    connectReq.on('timeout', () => { connectReq.destroy(); reject(new Error('Timeout')); });
    connectReq.end();
  });
}

export async function checkIp(): Promise<IpCheckResult> {
  const directIp = await fetchDirect().catch(() => 'error');

  const proxyUrl = getLocalProxyUrl();
  let proxyIp: string | null = null;
  if (proxyUrl) {
    proxyIp = await fetchViaProxy(proxyUrl).catch(() => 'error');
  }

  return { directIp, proxyIp };
}
