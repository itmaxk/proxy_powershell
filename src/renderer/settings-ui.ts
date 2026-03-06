import type { ElectronAPI } from '../preload/preload';
import type { ProxyConfig, ProxyProfile, ProxyType } from '../shared/types';
import { focusTerminal } from './terminal';

const api = (window as unknown as { electronAPI: ElectronAPI }).electronAPI;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const elProfileSelect = $<HTMLSelectElement>('profile-select');
const elProfileName = $<HTMLInputElement>('profile-name');
const btnNewProfile = $<HTMLButtonElement>('btn-new-profile');
const btnSaveProfile = $<HTMLButtonElement>('btn-save-profile');
const btnDeleteProfile = $<HTMLButtonElement>('btn-delete-profile');
const elType = $<HTMLSelectElement>('proxy-type');
const elHost = $<HTMLInputElement>('proxy-host');
const elPort = $<HTMLInputElement>('proxy-port');
const elUsername = $<HTMLInputElement>('proxy-username');
const elPassword = $<HTMLInputElement>('proxy-password');
const btnConnect = $<HTMLButtonElement>('btn-connect');
const btnDisconnect = $<HTMLButtonElement>('btn-disconnect');
const elIndicator = $<HTMLSpanElement>('status-indicator');
const elStatusText = $<HTMLSpanElement>('status-text');
const btnCheckIp = $<HTMLButtonElement>('btn-check-ip');
const elIpDirect = $<HTMLSpanElement>('ip-direct');
const elIpProxy = $<HTMLSpanElement>('ip-proxy');

let currentProfileId: number | null = null;

function getFormConfig(): ProxyConfig {
  return {
    type: elType.value as ProxyType,
    host: elHost.value.trim(),
    port: parseInt(elPort.value, 10) || 1080,
    username: elUsername.value.trim() || undefined,
    password: elPassword.value || undefined,
  };
}

function setFormFromProfile(profile: ProxyProfile): void {
  currentProfileId = profile.id;
  elProfileName.value = profile.name;
  elType.value = profile.type;
  elHost.value = profile.host;
  elPort.value = String(profile.port);
  elUsername.value = profile.username || '';
  elPassword.value = profile.password || '';
}

function clearForm(): void {
  currentProfileId = null;
  elProfileName.value = '';
  elType.value = 'socks5';
  elHost.value = '';
  elPort.value = '1080';
  elUsername.value = '';
  elPassword.value = '';
}

function setStatus(state: 'off' | 'on' | 'error', text: string): void {
  elIndicator.className = `indicator ${state}`;
  elStatusText.textContent = text;
}

function setButtons(connected: boolean): void {
  btnConnect.disabled = connected;
  btnDisconnect.disabled = !connected;
}

function setIpValue(el: HTMLSpanElement, value: string | null, state: 'loading' | 'success' | 'error' | ''): void {
  el.textContent = value || '\u2014';
  el.className = 'ip-value' + (state ? ` ${state}` : '');
}

async function runIpCheck(): Promise<void> {
  setIpValue(elIpDirect, 'checking...', 'loading');
  setIpValue(elIpProxy, 'checking...', 'loading');
  btnCheckIp.disabled = true;

  try {
    const result = await api.ip.check();

    const directOk = result.directIp && result.directIp !== 'error';
    setIpValue(elIpDirect, directOk ? result.directIp : 'unavailable', directOk ? 'success' : 'error');

    if (result.proxyIp === null) {
      setIpValue(elIpProxy, 'not connected', '');
    } else {
      const proxyOk = result.proxyIp !== 'error';
      setIpValue(elIpProxy, proxyOk ? result.proxyIp : 'unavailable', proxyOk ? 'success' : 'error');
    }
  } catch {
    setIpValue(elIpDirect, 'error', 'error');
    setIpValue(elIpProxy, 'error', 'error');
  }

  btnCheckIp.disabled = false;
}

async function loadProfilesList(selectId?: number): Promise<void> {
  const profiles = await api.profiles.list();

  elProfileSelect.innerHTML = '';

  if (profiles.length === 0) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '-- No profiles --';
    elProfileSelect.appendChild(opt);
    return;
  }

  for (const p of profiles) {
    const opt = document.createElement('option');
    opt.value = String(p.id);
    opt.textContent = p.name;
    elProfileSelect.appendChild(opt);
  }

  if (selectId) {
    elProfileSelect.value = String(selectId);
    const found = profiles.find((p) => p.id === selectId);
    if (found) setFormFromProfile(found);
  }
}

export async function initSettings(): Promise<void> {
  // Load profiles and select last used
  const lastProfile = await api.profiles.getLast();
  await loadProfilesList(lastProfile?.id);

  if (lastProfile) {
    setFormFromProfile(lastProfile);
  }

  elProfileSelect.addEventListener('change', async () => {
    const id = parseInt(elProfileSelect.value, 10);
    if (!id) return;
    const profiles = await api.profiles.list();
    const profile = profiles.find((p) => p.id === id);
    if (profile) setFormFromProfile(profile);
  });

  btnNewProfile.addEventListener('click', () => {
    clearForm();
    elProfileSelect.value = '';
    elProfileName.focus();
  });

  btnSaveProfile.addEventListener('click', async () => {
    const name = elProfileName.value.trim();
    if (!name) {
      elProfileName.focus();
      return;
    }
    const config = getFormConfig();
    if (!config.host) {
      setStatus('error', 'Host is required');
      return;
    }

    const saved = await api.profiles.save({
      id: currentProfileId || 0,
      name,
      ...config,
    });

    currentProfileId = saved.id;
    await loadProfilesList(saved.id);
  });

  btnDeleteProfile.addEventListener('click', async () => {
    if (!currentProfileId) return;
    await api.profiles.delete(currentProfileId);
    clearForm();
    await loadProfilesList();
  });

  btnConnect.addEventListener('click', async () => {
    const config = getFormConfig();
    if (!config.host) {
      setStatus('error', 'Host is required');
      return;
    }

    setStatus('off', 'Connecting...');
    btnConnect.disabled = true;

    const status = await api.proxy.start({
      ...config,
      profileId: currentProfileId || undefined,
    });
    if (status.running) {
      setStatus('on', `Connected (port ${status.localPort})`);
      setButtons(true);
      focusTerminal();
      runIpCheck();
    } else {
      setStatus('error', status.error || 'Connection failed');
      setButtons(false);
    }
  });

  btnDisconnect.addEventListener('click', async () => {
    btnDisconnect.disabled = true;
    await api.proxy.stop();
    setStatus('off', 'Disconnected');
    setButtons(false);
    setIpValue(elIpProxy, 'not connected', '');
    focusTerminal();
  });

  btnCheckIp.addEventListener('click', runIpCheck);
}
