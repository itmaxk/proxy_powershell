const fs = require('fs');
const path = require('path');

const nodePtyDir = path.join(__dirname, '..', 'node_modules', 'node-pty');

function patchFile(relPath, patches) {
  const filePath = path.join(nodePtyDir, relPath);
  if (!fs.existsSync(filePath)) {
    console.log(`  ${relPath} not found, skipping`);
    return;
  }
  let content = fs.readFileSync(filePath, 'utf-8');
  let changed = false;
  for (const [pattern, replacement] of patches) {
    const re = pattern instanceof RegExp ? pattern : new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    const newContent = content.replace(re, replacement);
    if (newContent !== content) {
      content = newContent;
      changed = true;
    }
  }
  if (changed) {
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`  Patched: ${relPath}`);
  } else {
    console.log(`  Already patched or no changes needed: ${relPath}`);
  }
}

console.log('Patching node-pty for Windows build compatibility...');

// Patch winpty.gyp: fix .bat paths, remove Spectre
patchFile('deps/winpty/src/winpty.gyp', [
  [/&& GetCommitHash\.bat/g, '&& .\\\\GetCommitHash.bat'],
  [/&& UpdateGenVersion\.bat/g, '&& .\\\\UpdateGenVersion.bat'],
  [/,?\s*'SpectreMitigation':\s*'Spectre'/g, ''],
]);

// Patch binding.gyp: remove Spectre
patchFile('binding.gyp', [
  [/,?\s*'SpectreMitigation':\s*'Spectre'/g, ''],
]);

console.log('Done.');
