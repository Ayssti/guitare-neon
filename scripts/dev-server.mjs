#!/usr/bin/env node
/**
 * Starts the local YouTube -> MP3 conversion API alongside Angular dev server (`ng serve`).
 */

import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

function isWslMountedWindowsDrive() {
  if (process.platform !== 'linux' || !/^\/mnt\/[a-z]\//i.test(PROJECT_ROOT)) {
    return false;
  }
  try {
    return fs.readFileSync('/proc/version', 'utf8').toLowerCase().includes('microsoft');
  } catch {
    return false;
  }
}

const children = [];
let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (child && !child.killed) {
      try {
        child.kill('SIGTERM');
      } catch {
        // ignore
      }
    }
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

const apiServer = spawn(process.execPath, [path.join(__dirname, 'youtube-mp3-server.mjs')], {
  cwd: PROJECT_ROOT,
  stdio: 'inherit'
});
children.push(apiServer);

const ngBin = path.join(
  PROJECT_ROOT,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'ng.cmd' : 'ng'
);

const extraArgs = process.argv.slice(2);
const ngArgs = ['serve', '--port', '4200', '--proxy-config', 'proxy.conf.json'];

const hasPollFlag = extraArgs.some(a => a === '--poll' || a.startsWith('--poll='));
if (!hasPollFlag && isWslMountedWindowsDrive()) {
  console.log('[dev] WSL sur lecteur Windows (/mnt/...) détecté : activation du polling (--poll 500) pour le watch.');
  ngArgs.push('--poll', '500');
}
ngArgs.push(...extraArgs);

const ngServe = spawn(ngBin, ngArgs, {
  cwd: PROJECT_ROOT,
  stdio: 'inherit',
  shell: process.platform === 'win32'
});
children.push(ngServe);

ngServe.on('exit', (code) => {
  shutdown(code ?? 0);
});
