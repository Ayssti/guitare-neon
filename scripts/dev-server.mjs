#!/usr/bin/env node
/**
 * Starts the local YouTube -> MP3 conversion API alongside Angular dev server (`ng serve`).
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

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

const ngServe = spawn(ngBin, ['serve', '--port', '4200', '--proxy-config', 'proxy.conf.json'], {
  cwd: PROJECT_ROOT,
  stdio: 'inherit',
  shell: process.platform === 'win32'
});
children.push(ngServe);

ngServe.on('exit', (code) => {
  shutdown(code ?? 0);
});
