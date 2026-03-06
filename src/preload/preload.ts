import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from '../shared/constants';
import type { ProxyConfig, ProxyStatus, ProxyProfile, TerminalSize, IpCheckResult } from '../shared/types';

const api = {
  proxy: {
    start: (config: ProxyConfig & { profileId?: number }): Promise<ProxyStatus> =>
      ipcRenderer.invoke(IPC.PROXY_START, config),
    stop: (): Promise<ProxyStatus> =>
      ipcRenderer.invoke(IPC.PROXY_STOP),
    status: (): Promise<ProxyStatus> =>
      ipcRenderer.invoke(IPC.PROXY_STATUS),
  },
  pty: {
    spawn: (size: TerminalSize): Promise<void> =>
      ipcRenderer.invoke(IPC.PTY_SPAWN, size),
    write: (data: string): void =>
      ipcRenderer.send(IPC.PTY_WRITE, data),
    resize: (size: TerminalSize): void =>
      ipcRenderer.send(IPC.PTY_RESIZE, size),
    onData: (cb: (data: string) => void) => {
      const listener = (_e: Electron.IpcRendererEvent, data: string) => cb(data);
      ipcRenderer.on(IPC.PTY_DATA, listener);
      return () => ipcRenderer.removeListener(IPC.PTY_DATA, listener);
    },
    onExit: (cb: (code: number) => void) => {
      const listener = (_e: Electron.IpcRendererEvent, code: number) => cb(code);
      ipcRenderer.on(IPC.PTY_EXIT, listener);
      return () => ipcRenderer.removeListener(IPC.PTY_EXIT, listener);
    },
  },
  profiles: {
    list: (): Promise<ProxyProfile[]> =>
      ipcRenderer.invoke(IPC.PROFILES_LIST),
    save: (profile: Omit<ProxyProfile, 'lastUsedAt'>): Promise<ProxyProfile> =>
      ipcRenderer.invoke(IPC.PROFILES_SAVE, profile),
    delete: (id: number): Promise<void> =>
      ipcRenderer.invoke(IPC.PROFILES_DELETE, id),
    getLast: (): Promise<ProxyProfile | null> =>
      ipcRenderer.invoke(IPC.PROFILES_GET_LAST),
  },
  ip: {
    check: (): Promise<IpCheckResult> =>
      ipcRenderer.invoke(IPC.IP_CHECK),
  },
};

export type ElectronAPI = typeof api;

contextBridge.exposeInMainWorld('electronAPI', api);
