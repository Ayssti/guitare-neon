#!/usr/bin/env node
/**
 * Downloads standalone `yt-dlp` and `ffmpeg` binaries into `src-tauri/binaries/`
 * using Tauri's target-triple naming convention.
 *
 * Works for both:
 *  - Local browser dev (`npm start`)
 *  - Tauri Desktop (`npm run tauri:dev` and `npm run tauri:build:bundled`)
 *
 * Usage:
 *   npm run setup:youtube            (auto-detects OS; under WSL downloads both Linux + Windows)
 *   node scripts/setup-youtube-tools.mjs --windows
 *   node scripts/setup-youtube-tools.mjs --linux
 *   node scripts/setup-youtube-tools.mjs --all
 *   node scripts/setup-youtube-tools.mjs --force
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const BINARIES_DIR = path.join(PROJECT_ROOT, 'src-tauri', 'binaries');

const TARGETS = {
  windows: {
    label: 'Windows x64',
    triple: 'x86_64-pc-windows-msvc',
    ext: '.exe',
    ytDlpUrl: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe',
    ffmpegArchiveUrl:
      'https://github.com/yt-dlp/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip',
    ffmpegArchiveType: 'zip',
    ffmpegEntryName: 'ffmpeg.exe'
  },
  linux: {
    label: 'Linux x64',
    triple: 'x86_64-unknown-linux-gnu',
    ext: '',
    ytDlpUrl: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux',
    ffmpegArchiveUrl:
      'https://github.com/yt-dlp/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-linux64-gpl.tar.xz',
    ffmpegArchiveType: 'tar.xz',
    ffmpegEntryName: 'ffmpeg'
  }
};

function isWsl() {
  if (process.platform !== 'linux') return false;
  try {
    return fs.readFileSync('/proc/version', 'utf8').toLowerCase().includes('microsoft');
  } catch {
    return false;
  }
}

async function downloadFile(url, destPath) {
  console.log(`  ↓ Downloading ${url}`);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status} downloading ${url}`);
  }
  await fsp.mkdir(path.dirname(destPath), { recursive: true });
  const fileStream = fs.createWriteStream(destPath);
  await pipeline(Readable.fromWeb(res.body), fileStream);
}

function findFileRecursive(dir, fileName) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findFileRecursive(full, fileName);
      if (found) return found;
    } else if (entry.isFile() && entry.name.toLowerCase() === fileName.toLowerCase()) {
      return full;
    }
  }
  return null;
}

function extractArchive(archivePath, archiveType, extractDir) {
  if (archiveType === 'tar.xz') {
    const res = spawnSync('tar', ['-xJf', archivePath, '-C', extractDir], {
      stdio: 'inherit'
    });
    if (res.status !== 0) {
      throw new Error(`tar extraction failed for ${archivePath}`);
    }
    return;
  }

  // zip extraction
  if (process.platform === 'win32') {
    const tarRes = spawnSync('tar', ['-xf', archivePath, '-C', extractDir], {
      stdio: 'ignore'
    });
    if (tarRes.status === 0) return;

    const psRes = spawnSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Expand-Archive -Path '${archivePath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`
      ],
      { stdio: 'inherit' }
    );
    if (psRes.status !== 0) {
      throw new Error(`Zip extraction failed for ${archivePath}`);
    }
    return;
  }

  // Linux/macOS zip extraction via unzip or python3
  const unzipRes = spawnSync('unzip', ['-q', '-o', archivePath, '-d', extractDir], {
    stdio: 'ignore'
  });
  if (unzipRes.status === 0) return;

  const pyRes = spawnSync(
    'python3',
    ['-c', 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', archivePath, extractDir],
    { stdio: 'inherit' }
  );
  if (pyRes.status !== 0) {
    throw new Error(`Zip extraction failed for ${archivePath} (install unzip or python3).`);
  }
}

async function setupTarget(key, force) {
  const cfg = TARGETS[key];
  console.log(`\n=== Setting up YouTube tools for ${cfg.label} (${cfg.triple}) ===`);
  await fsp.mkdir(BINARIES_DIR, { recursive: true });

  const ytDlpDest = path.join(BINARIES_DIR, `yt-dlp-${cfg.triple}${cfg.ext}`);
  const ffmpegDest = path.join(BINARIES_DIR, `ffmpeg-${cfg.triple}${cfg.ext}`);

  // 1. yt-dlp
  if (!force && fs.existsSync(ytDlpDest) && fs.statSync(ytDlpDest).size > 1_000_000) {
    console.log(`  ✓ yt-dlp already present: ${path.relative(PROJECT_ROOT, ytDlpDest)}`);
  } else {
    await downloadFile(cfg.ytDlpUrl, ytDlpDest);
    if (cfg.ext === '') {
      await fsp.chmod(ytDlpDest, 0o755);
    }
    console.log(`  ✓ Saved ${path.relative(PROJECT_ROOT, ytDlpDest)}`);
  }

  // 2. ffmpeg
  if (!force && fs.existsSync(ffmpegDest) && fs.statSync(ffmpegDest).size > 5_000_000) {
    console.log(`  ✓ ffmpeg already present: ${path.relative(PROJECT_ROOT, ffmpegDest)}`);
  } else {
    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), `gn-ffmpeg-${key}-`));
    try {
      const archivePath = path.join(tmpDir, `ffmpeg.${cfg.ffmpegArchiveType}`);
      const extractDir = path.join(tmpDir, 'extracted');
      await fsp.mkdir(extractDir, { recursive: true });

      await downloadFile(cfg.ffmpegArchiveUrl, archivePath);
      console.log('  ⚙ Extracting ffmpeg binary...');
      extractArchive(archivePath, cfg.ffmpegArchiveType, extractDir);

      const found = findFileRecursive(extractDir, cfg.ffmpegEntryName);
      if (!found) {
        throw new Error(`Could not locate ${cfg.ffmpegEntryName} inside downloaded archive.`);
      }

      await fsp.copyFile(found, ffmpegDest);
      if (cfg.ext === '') {
        await fsp.chmod(ffmpegDest, 0o755);
      }
      console.log(`  ✓ Saved ${path.relative(PROJECT_ROOT, ffmpegDest)}`);
    } finally {
      await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const force = args.has('--force');

  const selected = [];
  if (args.has('--all')) {
    selected.push('windows', 'linux');
  } else {
    if (args.has('--windows')) selected.push('windows');
    if (args.has('--linux')) selected.push('linux');
  }

  if (selected.length === 0) {
    if (process.platform === 'win32') {
      selected.push('windows');
    } else if (isWsl()) {
      selected.push('linux', 'windows');
    } else if (process.platform === 'linux') {
      selected.push('linux');
    } else {
      console.log('Unsupported auto-setup platform. Install yt-dlp and ffmpeg via Homebrew: brew install yt-dlp ffmpeg');
      return;
    }
  }

  for (const target of selected) {
    await setupTarget(target, force);
  }

  console.log('\nDone! YouTube -> MP3 import is now ready for local dev (`npm start`) and Tauri Desktop.');
}

main().catch((err) => {
  console.error('\nSetup failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
