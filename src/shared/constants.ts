export const IPC = {
  PROXY_START: 'proxy:start',
  PROXY_STOP: 'proxy:stop',
  PROXY_STATUS: 'proxy:status',

  PTY_SPAWN: 'pty:spawn',
  PTY_DATA: 'pty:data',
  PTY_WRITE: 'pty:write',
  PTY_RESIZE: 'pty:resize',
  PTY_EXIT: 'pty:exit',

  PROFILES_LIST: 'profiles:list',
  PROFILES_SAVE: 'profiles:save',
  PROFILES_DELETE: 'profiles:delete',
  PROFILES_GET_LAST: 'profiles:getLast',

  IP_CHECK: 'ip:check',
} as const;
