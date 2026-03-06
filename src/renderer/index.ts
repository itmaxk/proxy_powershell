import { initTerminal } from './terminal';
import { initSettings } from './settings-ui';

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('terminal-container');
  if (container) {
    initTerminal(container);
  }
  initSettings();
});
