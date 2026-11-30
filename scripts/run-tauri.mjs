#!/usr/bin/env node
/**
 * Smart Tauri runner that works seamlessly from both Windows PowerShell and WSL.
 *
 * When invoked from WSL (where Rust/cargo is installed on Windows rather than Linux):
 *  1. Runs the Angular production build in WSL (matching WSL `node_modules`).
 *  2. Delegates `tauri build` to Windows PowerShell using Windows `cargo.exe` & `node.exe`
 *     so it produces native Windows `.exe` / `.msi` installers with zero manual switching.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const bundled = args.includes('--bundled');
const mode = args.includes('--dev') ? 'dev' : 'build';

function isWsl() {
  if (process.platform !== 'linux') return false;
  try {
    return fs.readFileSync('/proc/version', 'utf8').toLowerCase().includes('microsoft');
  } catch {
    return false;
  }
}

function hasCargoInPath() {
  const res = spawnSync('cargo', ['--version'], { stdio: 'ignore' });
  return res.status === 0;
}

function wslToWindowsPath(p) {
  const res = spawnSync('wslpath', ['-w', p], { encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`wslpath failed for ${p}: ${res.stderr}`);
  }
  return res.stdout.trim();
}

function runWindowsTauriFromWsl() {
  if (mode === 'dev') {
    console.error(
      '\n[tauri] Rust/Cargo is installed on Windows, not inside WSL.\n' +
        'For live desktop dev (`tauri:dev`), run from Windows PowerShell:\n' +
        '  npm install && npm run tauri:dev\n'
    );
    process.exit(1);
  }

  // Verify bundled binaries exist when --bundled is requested
  if (bundled) {
    const winYtDlp = path.join(PROJECT_ROOT, 'src-tauri', 'binaries', 'yt-dlp-x86_64-pc-windows-msvc.exe');
    const winFfmpeg = path.join(PROJECT_ROOT, 'src-tauri', 'binaries', 'ffmpeg-x86_64-pc-windows-msvc.exe');
    if (!fs.existsSync(winYtDlp) || !fs.existsSync(winFfmpeg)) {
      console.log('[tauri] Windows sidecar binaries missing — running setup:youtube --windows...');
      const setupRes = spawnSync(
        process.execPath,
        [path.join(__dirname, 'setup-youtube-tools.mjs'), '--windows'],
        { cwd: PROJECT_ROOT, stdio: 'inherit' }
      );
      if (setupRes.status !== 0) process.exit(setupRes.status ?? 1);
    }
  }

  // Step 1: Build Angular frontend in WSL
  console.log('[tauri] Building Angular frontend...');
  const ngBuild = spawnSync('npm', ['run', 'build'], {
    cwd: PROJECT_ROOT,
    stdio: 'inherit'
  });
  if (ngBuild.status !== 0) {
    process.exit(ngBuild.status ?? 1);
  }

  // Step 2: Create temporary merged Tauri override config (skips beforeBuildCommand on Windows)
  const overrideConfig = {
    build: { beforeBuildCommand: '' },
    ...(bundled
      ? {
          bundle: {
            externalBin: ['binaries/yt-dlp', 'binaries/ffmpeg']
          }
        }
      : {})
  };

  const tmpConfigInRepo = path.join(PROJECT_ROOT, 'src-tauri', '.tauri.override.tmp.json');
  fs.writeFileSync(tmpConfigInRepo, JSON.stringify(overrideConfig, null, 2), 'utf8');

  let exitCode = 1;
  try {
    const winRoot = wslToWindowsPath(PROJECT_ROOT);
    const winCfg = wslToWindowsPath(tmpConfigInRepo);
    console.log('[tauri] Launching native Windows Tauri build via PowerShell...');

    const psScript = [
      '$ErrorActionPreference = "Stop"',
      '$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")',
      `Set-Location -LiteralPath '${winRoot.replace(/'/g, "''")}'`,
      `npx.cmd --yes @tauri-apps/cli@2.5.0 build -c '${winCfg.replace(/'/g, "''")}'`
    ].join('; ');

    const psRes = spawnSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
      stdio: 'inherit'
    });
    exitCode = psRes.status ?? 1;
  } finally {
    fs.rmSync(tmpConfigInRepo, { force: true });
  }
  process.exit(exitCode);
}

function runNativeTauri() {
  if (bundled && process.platform === 'win32') {
    const winYtDlp = path.join(PROJECT_ROOT, 'src-tauri', 'binaries', 'yt-dlp-x86_64-pc-windows-msvc.exe');
    const winFfmpeg = path.join(PROJECT_ROOT, 'src-tauri', 'binaries', 'ffmpeg-x86_64-pc-windows-msvc.exe');
    if (!fs.existsSync(winYtDlp) || !fs.existsSync(winFfmpeg)) {
      console.log('[tauri] Sidecar binaries missing — running setup:youtube...');
      const setupRes = spawnSync(
        process.execPath,
        [path.join(__dirname, 'setup-youtube-tools.mjs')],
        { cwd: PROJECT_ROOT, stdio: 'inherit' }
      );
      if (setupRes.status !== 0) process.exit(setupRes.status ?? 1);
    }
  }

  // Ensure ~/.cargo/bin is on PATH on Windows/Unix
  const env = { ...process.env };
  const cargoBin = path.join(os.homedir(), '.cargo', 'bin');
  if (fs.existsSync(cargoBin)) {
    const sep = process.platform === 'win32' ? ';' : ':';
    env.PATH = `${cargoBin}${sep}${env.PATH || env.Path || ''}`;
    if (process.platform === 'win32') env.Path = env.PATH;
  }

  const tauriBin = path.join(
    PROJECT_ROOT,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'tauri.cmd' : 'tauri'
  );

  const tauriArgs = [mode];
  if (bundled && mode === 'build') {
    tauriArgs.push('-c', path.join('src-tauri', 'tauri.sidecars.conf.json'));
  }

  const res = spawnSync(tauriBin, tauriArgs, {
    cwd: PROJECT_ROOT,
    stdio: 'inherit',
    env,
    shell: process.platform === 'win32'
  });
  process.exit(res.status ?? 1);
}

if (isWsl() && !hasCargoInPath()) {
  runWindowsTauriFromWsl();
} else {
  runNativeTauri();
}
