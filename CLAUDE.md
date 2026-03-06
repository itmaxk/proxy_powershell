# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install          # Install deps (postinstall auto-patches node-pty for Windows)
npm start            # Run in dev mode (electron-forge + vite dev server)
npm run package      # Package app (no installer)
npm run make         # Build distributable ZIP
```

No test runner or linter is configured.

## Architecture

Electron app (main + preload + renderer) built with Electron Forge and Vite. TypeScript throughout, no framework in renderer (vanilla DOM).

### Process boundaries

- **Main process** (`src/main/`) — PTY lifecycle, proxy server, SQLite database, IP checking, window state persistence
- **Preload** (`src/preload/preload.ts`) — context bridge exposing `electronAPI` to renderer via `ipcRenderer.invoke`/`send`
- **Renderer** (`src/renderer/`) — xterm.js terminal, sidebar UI for proxy settings, no bundled framework

### Key data flows

**Terminal I/O:** renderer xterm.js `onData` → IPC `pty:write` (fire-and-forget `send`) → `pty-manager.writeToPty` → node-pty. Reverse: node-pty `onData` → IPC `pty:data` → xterm `write`.

**Proxy connect:** renderer → IPC `proxy:start` (invoke) → `proxy-manager.startProxy` (starts local proxy-chain server on random port) → `pty-manager.spawnPty` (respawns PowerShell with `HTTP_PROXY`/`HTTPS_PROXY` env vars + injects .NET proxy config via `ps-init-script.ts`).

**PTY respawn race condition (important):** When PTY is respawned (connect/disconnect), the old process's async `onExit` callback can fire after the new PTY is assigned. The `onExit` handler guards against this with an identity check (`if (ptyProcess === thisProcess)`).

### Native modules

`node-pty` and `better-sqlite3` are native modules externalized in Vite config (`vite.main.config.ts`, `vite.preload.config.ts`) and unpacked from asar (`forge.config.ts`). The `postinstall` script (`scripts/patch-node-pty.js`) patches node-pty gyp files for Windows build compatibility (bat paths, Spectre mitigation removal).

### Persistent storage

- **SQLite** (`proxy-profiles.db` in `userData`) — proxy profiles via better-sqlite3
- **JSON** (`window-state.json` in `userData`) — window position/size/maximized state

### IPC channel names

All defined in `src/shared/constants.ts` as `IPC` object. Handlers use `ipcMain.handle` (request/response) for most operations and `ipcMain.on` (fire-and-forget) for `pty:write` and `pty:resize`.

### Renderer structure

- `terminal.ts` — xterm.js setup, clipboard (right-click paste, Ctrl+Shift+C/V), focus management
- `settings-ui.ts` — sidebar form logic, profile CRUD, connect/disconnect, IP check display
- `styles.css` — Catppuccin Mocha theme, all custom CSS (no CSS framework)
