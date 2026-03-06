import { ipcMain, BrowserWindow } from 'electron';
import { IPC } from '../shared/constants';
import type { ProxyConfig, ProxyProfile, TerminalSize } from '../shared/types';
import { startProxy, stopProxy, getProxyStatus, getLocalProxyUrl } from './proxy-manager';
import { spawnPty, writeToPty, resizePty, killPty } from './pty-manager';
import { listProfiles, saveProfile, deleteProfile, getLastUsedProfile, touchProfile } from './db';
import { checkIp } from './ip-checker';

export function registerIpcHandlers(getWindow: () => BrowserWindow | null): void {
  ipcMain.handle(IPC.PROXY_START, async (_e, config: ProxyConfig & { profileId?: number }) => {
    try {
      if (config.profileId) {
        touchProfile(config.profileId);
      }
      const status = await startProxy(config);

      // Respawn PTY with new proxy env
      const win = getWindow();
      if (win) {
        spawnPty(win, getLocalProxyUrl());
      }

      return status;
    } catch (err) {
      return { running: false, localPort: null, error: String(err) };
    }
  });

  ipcMain.handle(IPC.PROXY_STOP, async () => {
    await stopProxy();

    // Respawn PTY without proxy
    const win = getWindow();
    if (win) {
      spawnPty(win, null);
    }

    return getProxyStatus();
  });

  ipcMain.handle(IPC.PROXY_STATUS, () => {
    return getProxyStatus();
  });

  ipcMain.handle(IPC.PTY_SPAWN, (_e, size: TerminalSize) => {
    const win = getWindow();
    if (win) {
      spawnPty(win, getLocalProxyUrl(), size);
    }
  });

  ipcMain.on(IPC.PTY_WRITE, (_e, data: string) => {
    writeToPty(data);
  });

  ipcMain.on(IPC.PTY_RESIZE, (_e, size: TerminalSize) => {
    resizePty(size);
  });

  ipcMain.handle(IPC.PROFILES_LIST, () => {
    return listProfiles();
  });

  ipcMain.handle(IPC.PROFILES_SAVE, (_e, profile: Omit<ProxyProfile, 'lastUsedAt'>) => {
    return saveProfile(profile);
  });

  ipcMain.handle(IPC.PROFILES_DELETE, (_e, id: number) => {
    deleteProfile(id);
  });

  ipcMain.handle(IPC.PROFILES_GET_LAST, () => {
    return getLastUsedProfile();
  });

  ipcMain.handle(IPC.IP_CHECK, async () => {
    return checkIp();
  });
}

export function cleanupIpc(): void {
  killPty();
}
