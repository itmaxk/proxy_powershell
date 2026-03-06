import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebglAddon } from '@xterm/addon-webgl';
import '@xterm/xterm/css/xterm.css';
import type { ElectronAPI } from '../preload/preload';

const api = (window as unknown as { electronAPI: ElectronAPI }).electronAPI;

let terminal: Terminal | null = null;
let fitAddon: FitAddon | null = null;

export function focusTerminal(): void {
  terminal?.focus();
}

export function initTerminal(container: HTMLElement): void {
  terminal = new Terminal({
    cursorBlink: true,
    fontSize: 14,
    fontFamily: "'Cascadia Code', 'Consolas', monospace",
    theme: {
      background: '#1e1e2e',
      foreground: '#cdd6f4',
      cursor: '#f5e0dc',
      selectionBackground: '#45475a',
      black: '#45475a',
      red: '#f38ba8',
      green: '#a6e3a1',
      yellow: '#f9e2af',
      blue: '#89b4fa',
      magenta: '#cba6f7',
      cyan: '#94e2d5',
      white: '#bac2de',
      brightBlack: '#585b70',
      brightRed: '#f38ba8',
      brightGreen: '#a6e3a1',
      brightYellow: '#f9e2af',
      brightBlue: '#89b4fa',
      brightMagenta: '#cba6f7',
      brightCyan: '#94e2d5',
      brightWhite: '#a6adc8',
    },
  });

  fitAddon = new FitAddon();
  terminal.loadAddon(fitAddon);

  terminal.open(container);

  try {
    terminal.loadAddon(new WebglAddon());
  } catch {
    // WebGL not available, fallback to canvas
  }

  fitAddon.fit();
  terminal.focus();

  // Re-focus terminal when clicking on it (after sidebar interaction)
  container.addEventListener('mousedown', () => {
    setTimeout(() => terminal?.focus(), 0);
  });

  // Right-click: copy selection or paste from clipboard
  container.addEventListener('contextmenu', async (e) => {
    e.preventDefault();
    if (!terminal) return;

    const selection = terminal.getSelection();
    if (selection) {
      await navigator.clipboard.writeText(selection);
      terminal.clearSelection();
    } else {
      const text = await navigator.clipboard.readText();
      if (text) api.pty.write(text);
    }
    terminal.focus();
  });

  // Ctrl+Shift+C / Ctrl+Shift+V keyboard shortcuts
  terminal.attachCustomKeyEventHandler((e) => {
    if (e.ctrlKey && e.shiftKey && e.type === 'keydown') {
      if (e.key === 'C') {
        const selection = terminal!.getSelection();
        if (selection) {
          navigator.clipboard.writeText(selection);
          terminal!.clearSelection();
        }
        return false;
      }
      if (e.key === 'V') {
        navigator.clipboard.readText().then((text) => {
          if (text) api.pty.write(text);
        });
        return false;
      }
    }
    return true;
  });

  // Relay terminal input to PTY
  terminal.onData((data) => {
    api.pty.write(data);
  });

  // Receive PTY output
  api.pty.onData((data) => {
    terminal?.write(data);
  });

  api.pty.onExit((code) => {
    terminal?.writeln(`\r\n[Process exited with code ${code}]`);
  });

  // Handle window resize
  const resizeObserver = new ResizeObserver(() => {
    fitAddon?.fit();
  });
  resizeObserver.observe(container);

  terminal.onResize(({ cols, rows }) => {
    api.pty.resize({ cols, rows });
  });

  // Spawn initial PTY
  const { cols, rows } = terminal;
  api.pty.spawn({ cols, rows });
}
