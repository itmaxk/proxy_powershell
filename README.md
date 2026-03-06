# Proxy PowerShell

Electron-based terminal application that runs PowerShell through a proxy server. Supports SOCKS5, HTTP, and HTTPS proxies with named profiles stored in a local SQLite database.

## Features

- **PowerShell terminal** with full PTY support (xterm.js + node-pty)
- **Proxy protocols**: SOCKS5, HTTP, HTTPS
- **Named profiles**: save, load, and delete proxy configurations
- **Auto-restore**: last used profile is automatically selected on startup
- **IP checker**: verify your direct IP and proxy IP with one click
- **Catppuccin Mocha** dark theme

## Requirements

- **Node.js** 18+
- **npm** 9+
- **Windows** (uses PowerShell and node-pty with Windows build)
- C++ build tools for native modules (node-pty, better-sqlite3)

## Installation

```bash
git clone <repository-url>
cd proxy_powershell
npm install
```

The `postinstall` script automatically patches `node-pty` for Windows build compatibility.

## Usage

### Starting the app

```bash
npm start
```

### Proxy profiles

1. Fill in the proxy settings (type, host, port, and optional credentials).
2. Enter a name in the **Profile Name** field.
3. Click **Save** to store the profile in the local database.
4. Saved profiles appear in the **Profile** dropdown. Select any profile to load its settings into the form.
5. Click **New** to clear the form and create a fresh profile.
6. Click **Delete** to remove the currently selected profile.

On restart, the application automatically selects the most recently used profile.

### Connecting

1. Select a profile or fill in proxy settings manually.
2. Click **Connect**. The app will:
   - Start a local HTTP proxy server (using [proxy-chain](https://github.com/apify/proxy-chain)) that forwards traffic through your upstream proxy.
   - Respawn the PowerShell terminal with `HTTP_PROXY` and `HTTPS_PROXY` environment variables pointing to the local proxy.
   - Automatically run an **IP check** to show your direct IP and proxy IP.
3. Click **Disconnect** to stop the proxy and respawn a clean terminal.

### IP check

The **Check IP** button queries [api.ipify.org](https://api.ipify.org) to determine:

- **Direct IP** — your real public IP address (request sent without proxy).
- **Proxy IP** — your IP as seen through the proxy tunnel (request sent via the local proxy server).

This check runs automatically after connecting. You can also click the button manually at any time.

If the proxy is not connected, the Proxy IP field shows "not connected".

## Building

```bash
# Package the app (no installer)
npm run package

# Create distributable (ZIP)
npm run make
```

## Project structure

```
src/
  main/
    index.ts            App entry point, window creation
    db.ts               SQLite database (better-sqlite3) for proxy profiles
    ipc-handlers.ts     IPC handler registration
    ip-checker.ts       Direct and proxied IP lookup
    proxy-manager.ts    Local proxy server (proxy-chain)
    pty-manager.ts      PowerShell PTY process (node-pty)
    ps-init-script.ts   PowerShell .NET proxy initialization
  preload/
    preload.ts          Context bridge API
  renderer/
    index.html          Main HTML
    index.ts            Renderer entry point
    settings-ui.ts      Sidebar UI logic (profiles, connect, IP check)
    terminal.ts         xterm.js terminal setup
    styles.css          Catppuccin Mocha theme
  shared/
    types.ts            TypeScript interfaces
    constants.ts        IPC channel names
```

## Technology stack

- [Electron](https://www.electronjs.org/) + [Electron Forge](https://www.electronforge.io/)
- [Vite](https://vitejs.dev/) (build tooling)
- [xterm.js](https://xtermjs.org/) (terminal emulator)
- [node-pty](https://github.com/microsoft/node-pty) (pseudo-terminal)
- [proxy-chain](https://github.com/apify/proxy-chain) (HTTP proxy server)
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) (SQLite database)
- TypeScript

## License

MIT
