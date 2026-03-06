import { app, BrowserWindow, screen } from 'electron';
import path from 'path';
import fs from 'fs';
import { registerIpcHandlers, cleanupIpc } from './ipc-handlers';
import { stopProxy } from './proxy-manager';
import { initDb } from './db';

let mainWindow: BrowserWindow | null = null;

interface WindowState {
  x?: number;
  y?: number;
  width: number;
  height: number;
  isMaximized?: boolean;
}

const DEFAULTS: WindowState = { width: 1300, height: 900 };

function getStatePath(): string {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWindowState(): WindowState {
  try {
    const data = fs.readFileSync(getStatePath(), 'utf-8');
    const state = JSON.parse(data) as WindowState;

    // Validate that the saved position is on a visible display
    if (state.x !== undefined && state.y !== undefined) {
      const visible = screen.getAllDisplays().some((d) => {
        const b = d.bounds;
        return (
          state.x! >= b.x - 100 &&
          state.x! < b.x + b.width &&
          state.y! >= b.y - 100 &&
          state.y! < b.y + b.height
        );
      });
      if (!visible) {
        delete state.x;
        delete state.y;
      }
    }

    return state;
  } catch {
    return DEFAULTS;
  }
}

function saveWindowState(win: BrowserWindow): void {
  const isMaximized = win.isMaximized();
  const bounds = isMaximized ? (win as any).__restoreBounds ?? win.getBounds() : win.getBounds();

  const state: WindowState = {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    isMaximized,
  };

  try {
    fs.writeFileSync(getStatePath(), JSON.stringify(state), 'utf-8');
  } catch {
    // ignore write errors
  }
}

function createWindow(): void {
  const state = loadWindowState();

  mainWindow = new BrowserWindow({
    x: state.x,
    y: state.y,
    width: state.width,
    height: state.height,
    minWidth: 800,
    minHeight: 500,
    title: 'Proxy PowerShell',
    backgroundColor: '#1e1e2e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (state.isMaximized) {
    mainWindow.maximize();
  }

  // Track bounds before maximize so we can save the restored size
  mainWindow.on('resize', () => {
    if (mainWindow && !mainWindow.isMaximized()) {
      (mainWindow as any).__restoreBounds = mainWindow.getBounds();
    }
  });
  mainWindow.on('move', () => {
    if (mainWindow && !mainWindow.isMaximized()) {
      (mainWindow as any).__restoreBounds = mainWindow.getBounds();
    }
  });

  // Vite dev server or production build
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  mainWindow.on('close', () => {
    if (mainWindow) saveWindowState(mainWindow);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

registerIpcHandlers(() => mainWindow);

app.whenReady().then(() => {
  initDb();
  createWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('before-quit', async () => {
  cleanupIpc();
  await stopProxy();
});

// Electron Forge Vite plugin globals
declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
declare const MAIN_WINDOW_VITE_NAME: string;
