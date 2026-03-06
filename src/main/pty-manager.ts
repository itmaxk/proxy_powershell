import * as pty from 'node-pty';
import { BrowserWindow } from 'electron';
import { IPC } from '../shared/constants';
import type { TerminalSize } from '../shared/types';
import { generatePsInitScript } from './ps-init-script';

let ptyProcess: pty.IPty | null = null;
let lastSize: TerminalSize = { cols: 120, rows: 30 };

export function spawnPty(
  win: BrowserWindow,
  localProxyUrl: string | null,
  size?: TerminalSize,
): void {
  killPty();
  if (size) lastSize = size;
  const effectiveSize = size || lastSize;

  const env: Record<string, string> = { ...process.env } as Record<string, string>;
  if (localProxyUrl) {
    env.HTTP_PROXY = localProxyUrl;
    env.HTTPS_PROXY = localProxyUrl;
    env.ALL_PROXY = localProxyUrl;
  }

  ptyProcess = pty.spawn('powershell.exe', ['-NoLogo'], {
    name: 'xterm-256color',
    cols: effectiveSize.cols,
    rows: effectiveSize.rows,
    cwd: process.env.USERPROFILE || 'C:\\',
    env,
  });

  ptyProcess.onData((data) => {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC.PTY_DATA, data);
    }
  });

  const thisProcess = ptyProcess;
  ptyProcess.onExit(({ exitCode }) => {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC.PTY_EXIT, exitCode);
    }
    // Only null out if this is still the active process (not replaced by a newer spawn)
    if (ptyProcess === thisProcess) {
      ptyProcess = null;
    }
  });

  // Inject .NET proxy config if proxy is active
  if (localProxyUrl) {
    const initScript = generatePsInitScript(localProxyUrl);
    ptyProcess.write(initScript + '\r');
  }
}

export function writeToPty(data: string): void {
  ptyProcess?.write(data);
}

export function resizePty(size: TerminalSize): void {
  lastSize = size;
  ptyProcess?.resize(size.cols, size.rows);
}

export function killPty(): void {
  if (ptyProcess) {
    ptyProcess.kill();
    ptyProcess = null;
  }
}
