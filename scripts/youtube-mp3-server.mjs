#!/usr/bin/env node
/**
 * Local-only YouTube -> MP3 conversion server for GuitareNeon development (`npm start`).
 * Zero external npm dependencies; uses local bundled binaries in `src-tauri/binaries/`
 * or system-installed `yt-dlp` and `ffmpeg`.
 */

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const BINARIES_DIR = path.join(PROJECT_ROOT, 'src-tauri', 'binaries');

const HOST = '127.0.0.1';
const PORT = Number(process.env.YT_API_PORT || 3847);
const MAX_BODY_BYTES = 16 * 1024;
const CONVERT_TIMEOUT_MS = 180_000;

function getTargetTriple() {
  const { platform, arch } = process;
  if (platform === 'win32') {
    return arch === 'arm64' ? 'aarch64-pc-windows-msvc' : 'x86_64-pc-windows-msvc';
  }
  if (platform === 'darwin') {
    return arch === 'arm64' ? 'aarch64-apple-darwin' : 'x86_64-apple-darwin';
  }
  return arch === 'arm64' ? 'aarch64-unknown-linux-gnu' : 'x86_64-unknown-linux-gnu';
}

function canExecute(binPath, versionFlag = '--version') {
  try {
    const res = spawnSync(binPath, [versionFlag], {
      stdio: 'ignore',
      windowsHide: true,
      timeout: 5000
    });
    return res.status === 0;
  } catch {
    return false;
  }
}

function resolveBinary(name) {
  const ext = process.platform === 'win32' ? '.exe' : '';
  const triple = getTargetTriple();
  const versionFlag = name === 'ffmpeg' ? '-version' : '--version';

  const candidates = [
    path.join(BINARIES_DIR, `${name}-${triple}${ext}`),
    path.join(BINARIES_DIR, `${name}${ext}`)
  ];

  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      candidates.push(path.join(localAppData, 'Microsoft', 'WinGet', 'Links', `${name}.exe`));
    }
    const userProfile = process.env.USERPROFILE;
    if (userProfile) {
      candidates.push(path.join(userProfile, 'scoop', 'shims', `${name}.exe`));
    }
    candidates.push(path.join('C:', 'ProgramData', 'chocolatey', 'bin', `${name}.exe`));
  }

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && canExecute(candidate, versionFlag)) {
      return candidate;
    }
  }

  if (canExecute(name, versionFlag)) {
    return name;
  }

  return null;
}

function isValidYoutubeUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtu.be'
    );
  } catch {
    return false;
  }
}

function sanitizeTitle(raw) {
  const cleaned = String(raw || '')
    .replace(/[<>:"/\\|?*\r\n]/g, '')
    .trim();
  return cleaned ? cleaned.slice(0, 110) : 'YouTube Audio';
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'X-Track-Title');
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('BODY_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function convertYoutubeToMp3(url) {
  const ytDlpBin = resolveBinary('yt-dlp');
  if (!ytDlpBin) {
    const err = new Error('MISSING_YT_DLP');
    err.code = 'MISSING_YT_DLP';
    throw err;
  }

  const ffmpegBin = resolveBinary('ffmpeg');
  if (!ffmpegBin) {
    const err = new Error('MISSING_FFMPEG');
    err.code = 'MISSING_FFMPEG';
    throw err;
  }

  const tempDir = path.join(os.tmpdir(), `guitare-neon-yt-${crypto.randomUUID()}`);
  await fsp.mkdir(tempDir, { recursive: true });

  try {
    const outputTemplate = path.join(tempDir, 'audio.%(ext)s');
    const args = [
      '--no-playlist',
      '--no-warnings',
      '--no-simulate',
      '--extract-audio',
      '--audio-format',
      'mp3',
      '--audio-quality',
      '192K',
      '--print',
      'title',
      '-o',
      outputTemplate
    ];

    if (path.isAbsolute(ffmpegBin)) {
      args.push('--ffmpeg-location', ffmpegBin);
    }

    args.push('--', url);

    const { stdout, stderr, exitCode, timedOut } = await new Promise((resolve, reject) => {
      const child = spawn(ytDlpBin, args, {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      });

      let out = '';
      let errOut = '';
      let isTimedOut = false;

      const timer = setTimeout(() => {
        isTimedOut = true;
        child.kill('SIGTERM');
      }, CONVERT_TIMEOUT_MS);

      child.stdout.on('data', (d) => {
        out += d.toString('utf8');
      });
      child.stderr.on('data', (d) => {
        errOut += d.toString('utf8');
      });
      child.on('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        resolve({ stdout: out, stderr: errOut, exitCode: code, timedOut: isTimedOut });
      });
    });

    if (timedOut) {
      throw new Error('Conversion timed out.');
    }
    if (exitCode !== 0) {
      const lastLine = stderr
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .pop();
      throw new Error(lastLine || 'yt-dlp conversion failed.');
    }

    const mp3Path = path.join(tempDir, 'audio.mp3');
    const mp3Buffer = await fsp.readFile(mp3Path);
    if (!mp3Buffer || mp3Buffer.length < 1024) {
      throw new Error('Converted MP3 file is empty.');
    }

    const rawTitle = stdout
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(Boolean);
    const title = sanitizeTitle(rawTitle);

    return { title, mp3Buffer };
  } finally {
    await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);

  if (req.method === 'GET' && reqUrl.pathname === '/api/health') {
    const ytDlp = Boolean(resolveBinary('yt-dlp'));
    const ffmpeg = Boolean(resolveBinary('ffmpeg'));
    sendJson(res, 200, { ok: true, ytDlp, ffmpeg });
    return;
  }

  if (req.method === 'POST' && reqUrl.pathname === '/api/youtube-mp3') {
    try {
      const body = await readJsonBody(req);
      const url = typeof body?.url === 'string' ? body.url.trim() : '';
      if (!isValidYoutubeUrl(url)) {
        sendJson(res, 400, { code: 'INVALID_URL', error: 'Invalid YouTube URL.' });
        return;
      }

      const { title, mp3Buffer } = await convertYoutubeToMp3(url);
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': mp3Buffer.length,
        'X-Track-Title': encodeURIComponent(title),
        'Cache-Control': 'no-store'
      });
      res.end(mp3Buffer);
    } catch (err) {
      const code = err?.code || 'CONVERT_FAILED';
      const status = code === 'MISSING_YT_DLP' || code === 'MISSING_FFMPEG' ? 503 : 500;
      sendJson(res, status, {
        code,
        error: err instanceof Error ? err.message : 'Conversion failed.'
      });
    }
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.on('error', (err) => {
  if (err?.code === 'EADDRINUSE') {
    console.log(`[yt-api] Local YouTube MP3 server already running on http://${HOST}:${PORT}`);
    process.exit(0);
  }
  console.error('[yt-api] Server error:', err);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const ytDlp = resolveBinary('yt-dlp');
  const ffmpeg = resolveBinary('ffmpeg');
  console.log(`[yt-api] Local YouTube MP3 server listening on http://${HOST}:${PORT}`);
  if (!ytDlp || !ffmpeg) {
    console.log(
      `[yt-api] Missing tools (${!ytDlp ? 'yt-dlp' : ''}${!ytDlp && !ffmpeg ? ', ' : ''}${!ffmpeg ? 'ffmpeg' : ''}). Run "npm run setup:youtube" to install them automatically.`
    );
  }
});
