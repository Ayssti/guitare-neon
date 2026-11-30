import { Injectable } from '@angular/core';
import type * as OrtModule from 'onnxruntime-web/wasm';

/**
 * CREMA (McFee & Bello, ISMIR 2017) 170-class chord vocabulary (pumpp `vocab='3567s'`),
 * sorted lexicographically to match sklearn LabelBinarizer class ordering.
 */
const CREMA_PITCHES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const CREMA_QUALITIES = [
  'min',
  'maj',
  'dim',
  'aug',
  'min6',
  'maj6',
  'min7',
  'maj7',
  '7',
  'dim7',
  'hdim7',
  'minmaj7',
  'sus2',
  'sus4'
] as const;

export type CremaQuality = (typeof CREMA_QUALITIES)[number];

export interface CremaLabelInfo {
  index: number;
  raw: string;
  isNoChord: boolean;
  isUnknown: boolean;
  rootPc: number; // 0..11, or -1 for N/X
  quality: CremaQuality | null;
}

export const CREMA_LABELS: readonly CremaLabelInfo[] = (() => {
  const rawList: string[] = ['N', 'X'];
  for (const p of CREMA_PITCHES) {
    for (const q of CREMA_QUALITIES) {
      rawList.push(`${p}:${q}`);
    }
  }
  rawList.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  return rawList.map((raw, index): CremaLabelInfo => {
    if (raw === 'N') {
      return { index, raw, isNoChord: true, isUnknown: false, rootPc: -1, quality: null };
    }
    if (raw === 'X') {
      return { index, raw, isNoChord: false, isUnknown: true, rootPc: -1, quality: null };
    }
    const [pitchStr, qualStr] = raw.split(':');
    const rootPc = CREMA_PITCHES.indexOf(pitchStr as (typeof CREMA_PITCHES)[number]);
    return {
      index,
      raw,
      isNoChord: false,
      isUnknown: false,
      rootPc,
      quality: qualStr as CremaQuality
    };
  });
})();

export interface CremaNeuralOutput {
  frameRate: number; // 44100 / 4096 ~= 10.7666 Hz
  numFrames: number;
  chordTag: Float32Array; // [numFrames * 170]
  chordPitch: Float32Array; // [numFrames * 12]
  chordRoot: Float32Array; // [numFrames * 13]
  chordBass: Float32Array; // [numFrames * 13]
}

export type LinkSegLabel = 'silence' | 'verse' | 'chorus' | 'intro' | 'outro' | 'inst' | 'bridge';

export interface NeuralStructureSegment {
  startSec: number;
  endSec: number;
  label: LinkSegLabel;
}

const CREMA_SR = 44100;
const CREMA_HOP = 4096;
const CREMA_CHUNK_SEC = 180;
const CREMA_OVERLAP_SEC = 4;

// LinkSeg constants (byte-faithful to Buisson, McFee & Essid ISMIR 2024 / LinkSeg-web)
const LINKSEG_SR = 22050;
const LINKSEG_N_FFT = 1024;
const LINKSEG_HOP = 256;
const LINKSEG_N_MELS = 64;
const LINKSEG_MEL_FRAMES = 64;
const LINKSEG_MAX_BEATS = 1500;
const LINKSEG_PAD = (LINKSEG_HOP * 64 - 2) / 2; // 8191
const LINKSEG_WIN_SAMPLES = LINKSEG_PAD * 2; // 16382
const LINKSEG_MIN_BEATS = 4;
const LINKSEG_LABELS: readonly LinkSegLabel[] = [
  'silence',
  'verse',
  'chorus',
  'intro',
  'outro',
  'inst',
  'bridge'
];

const MODEL_CACHE_NAME = 'guitare-neon-onnx-models-v1';
const CREMA_REMOTE_URL = 'https://huggingface.co/thebluescreen/crema-chords-onnx/resolve/main/crema_chords.onnx';
const LINKSEG_REMOTE_URL = 'https://huggingface.co/elicwhite/linkseg-7c-onnx/resolve/main/linkseg_7c.onnx';

@Injectable({ providedIn: 'root' })
export class NeuralAudioAnalysisService {
  private ortPromise: Promise<typeof OrtModule> | null = null;
  private cremaSessionPromise: Promise<OrtModule.InferenceSession> | null = null;
  private linksegSessionPromise: Promise<OrtModule.InferenceSession> | null = null;

  private hann1024: Float64Array | null = null;
  private melFb: Float32Array[] | null = null;
  private twiddle1024: { wr: Float64Array; wi: Float64Array } | null = null;

  private async getOrt(): Promise<typeof OrtModule> {
    if (!this.ortPromise) {
      this.ortPromise = import('onnxruntime-web/wasm').then((ort) => {
        ort.env.wasm.numThreads = 1;
        if (typeof document !== 'undefined' && document.baseURI) {
          ort.env.wasm.wasmPaths = new URL('./ort/', document.baseURI).href;
        }
        return ort;
      });
    }
    return this.ortPromise;
  }

  private async fetchModelBytes(localRelPath: string, remoteUrl: string, minBytes: number): Promise<Uint8Array> {
    const localUrl = typeof document !== 'undefined' && document.baseURI
      ? new URL(localRelPath, document.baseURI).href
      : localRelPath;

    // 1. Try local bundled asset first (instant, 100% offline in Tauri & GitHub Pages)
    try {
      const res = await fetch(localUrl);
      if (res.ok) {
        const buf = new Uint8Array(await res.arrayBuffer());
        if (buf.byteLength >= minBytes) {
          return buf;
        }
      }
    } catch {
      // fall through to cache/remote
    }

    // 2. Try browser Cache API for previously fetched remote models
    const hasCache = typeof caches !== 'undefined';
    if (hasCache) {
      try {
        const cache = await caches.open(MODEL_CACHE_NAME);
        const cached = await cache.match(remoteUrl);
        if (cached && cached.ok) {
          const buf = new Uint8Array(await cached.arrayBuffer());
          if (buf.byteLength >= minBytes) return buf;
        }
      } catch {
        // ignore cache errors
      }
    }

    // 3. Fallback: download from Hugging Face CDN and store in Cache API
    const remoteRes = await fetch(remoteUrl);
    if (!remoteRes.ok) {
      throw new Error(`Failed to fetch model (${remoteRes.status}): ${remoteUrl}`);
    }
    const cloneForCache = hasCache ? remoteRes.clone() : null;
    const buf = new Uint8Array(await remoteRes.arrayBuffer());
    if (buf.byteLength < minBytes) {
      throw new Error(`Downloaded model appears truncated (${buf.byteLength} bytes)`);
    }

    if (cloneForCache && hasCache) {
      caches
        .open(MODEL_CACHE_NAME)
        .then((c) => c.put(remoteUrl, cloneForCache))
        .catch(() => {});
    }
    return buf;
  }

  private async getCremaSession(): Promise<OrtModule.InferenceSession> {
    if (!this.cremaSessionPromise) {
      this.cremaSessionPromise = (async () => {
        const [ort, bytes] = await Promise.all([
          this.getOrt(),
          this.fetchModelBytes('./models/crema_chords.onnx', CREMA_REMOTE_URL, 2_000_000)
        ]);
        return ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
      })().catch((err) => {
        this.cremaSessionPromise = null;
        throw err;
      });
    }
    return this.cremaSessionPromise;
  }

  private async getLinkSegSession(): Promise<OrtModule.InferenceSession> {
    if (!this.linksegSessionPromise) {
      this.linksegSessionPromise = (async () => {
        const [ort, bytes] = await Promise.all([
          this.getOrt(),
          this.fetchModelBytes('./models/linkseg_7c.onnx', LINKSEG_REMOTE_URL, 1_000_000)
        ]);
        return ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
      })().catch((err) => {
        this.linksegSessionPromise = null;
        throw err;
      });
    }
    return this.linksegSessionPromise;
  }

  /**
   * Run CREMA structured chord recognition (170 classes + pitch/root/bass heads)
   * on 44.1 kHz mono PCM samples. Automatically chunks very long audio (> 5 min).
   */
  async analyzeChordsNeural(mono44k: Float32Array): Promise<CremaNeuralOutput> {
    const [ort, session] = await Promise.all([this.getOrt(), this.getCremaSession()]);

    // For normal songs (<= 5 min), run in a single pass so CREMA's global dB reference matches training exactly.
    const maxSinglePassSamples = CREMA_SR * 300;
    if (mono44k.length <= maxSinglePassSamples) {
      const tensor = new ort.Tensor('float32', mono44k, [1, mono44k.length]);
      const out = await session.run({ audio: tensor });
      const tagTensor = out['chord_tag'];
      const numFrames = Number(tagTensor.dims[0]);
      return {
        frameRate: CREMA_SR / CREMA_HOP,
        numFrames,
        chordTag: new Float32Array(tagTensor.data as Float32Array),
        chordPitch: new Float32Array(out['chord_pitch'].data as Float32Array),
        chordRoot: new Float32Array(out['chord_root'].data as Float32Array),
        chordBass: new Float32Array(out['chord_bass'].data as Float32Array)
      };
    }

    // Chunked pass for long mixes (> 5 min) to keep WASM memory low
    const totalFrames = Math.floor(mono44k.length / CREMA_HOP);
    const chordTag = new Float32Array(totalFrames * 170);
    const chordPitch = new Float32Array(totalFrames * 12);
    const chordRoot = new Float32Array(totalFrames * 13);
    const chordBass = new Float32Array(totalFrames * 13);

    const chunkSamples = CREMA_SR * CREMA_CHUNK_SEC;
    const overlapSamples = CREMA_SR * CREMA_OVERLAP_SEC;
    const stepSamples = chunkSamples - overlapSamples;

    let filledFrames = 0;
    for (let start = 0; start < mono44k.length; start += stepSamples) {
      const end = Math.min(mono44k.length, start + chunkSamples);
      const slice = mono44k.subarray(start, end);
      const tensor = new ort.Tensor('float32', slice, [1, slice.length]);
      const out = await session.run({ audio: tensor });

      const cFrames = Number(out['chord_tag'].dims[0]);
      const cTag = out['chord_tag'].data as Float32Array;
      const cPitch = out['chord_pitch'].data as Float32Array;
      const cRoot = out['chord_root'].data as Float32Array;
      const cBass = out['chord_bass'].data as Float32Array;

      const globalStartFrame = Math.floor(start / CREMA_HOP);
      const copyFromLocal = Math.max(0, filledFrames - globalStartFrame);
      const copyCount = Math.min(cFrames - copyFromLocal, totalFrames - filledFrames);

      if (copyCount > 0) {
        chordTag.set(
          cTag.subarray(copyFromLocal * 170, (copyFromLocal + copyCount) * 170),
          filledFrames * 170
        );
        chordPitch.set(
          cPitch.subarray(copyFromLocal * 12, (copyFromLocal + copyCount) * 12),
          filledFrames * 12
        );
        chordRoot.set(
          cRoot.subarray(copyFromLocal * 13, (copyFromLocal + copyCount) * 13),
          filledFrames * 13
        );
        chordBass.set(
          cBass.subarray(copyFromLocal * 13, (copyFromLocal + copyCount) * 13),
          filledFrames * 13
        );
        filledFrames += copyCount;
      }
      if (end >= mono44k.length) break;
    }

    return {
      frameRate: CREMA_SR / CREMA_HOP,
      numFrames: totalFrames,
      chordTag,
      chordPitch,
      chordRoot,
      chordBass
    };
  }

  /**
   * Run LinkSeg 7-class music structure analysis (Buisson, McFee & Essid, ISMIR 2024)
   * on 22.05 kHz mono PCM + beat timestamps.
   */
  async analyzeStructureNeural(
    mono22k: Float32Array,
    beatTimes: number[],
    duration: number,
    peakWindowSeconds = 8,
    tau = 0
  ): Promise<NeuralStructureSegment[]> {
    if (beatTimes.length < LINKSEG_MIN_BEATS || mono22k.length < LINKSEG_N_FFT) {
      return [];
    }

    const { beatTimes: modelBeats, windows } = this.buildLinkSegWindows(beatTimes, mono22k);
    const nBeats = windows.length;
    if (nBeats < LINKSEG_MIN_BEATS) return [];

    const melData = this.computeMelWindows(windows);
    const [ort, session] = await Promise.all([this.getOrt(), this.getLinkSegSession()]);

    const melTensor = new ort.Tensor('float32', melData, [
      nBeats,
      1,
      LINKSEG_N_MELS,
      LINKSEG_MEL_FRAMES
    ]);
    const out = await session.run({ mel: melTensor });

    const bound = out['bound'].data as Float32Array;
    const label = out['label'].data as Float32Array;

    return this.decodeLinkSeg(bound, label, modelBeats, duration, peakWindowSeconds, tau);
  }

  // =========================================================================
  // LinkSeg preprocessing (beat-synchronous log-mel windows, torchaudio HTK)
  // =========================================================================

  private buildLinkSegWindows(
    beatTimes: number[],
    wave22k: Float32Array
  ): { beatTimes: number[]; windows: Float32Array[] } {
    const uniqueFrames = new Set<number>([0]);
    for (const t of beatTimes) {
      const f = Math.floor((t * LINKSEG_SR) / LINKSEG_HOP);
      if (f >= 0) uniqueFrames.add(f);
    }
    let frames = Array.from(uniqueFrames).sort((a, b) => a - b);
    while (frames.length > LINKSEG_MAX_BEATS) {
      frames = frames.filter((_, i) => i % 2 === 0);
    }

    const quantizedBeats = frames.map((f) => (f * LINKSEG_HOP) / LINKSEG_SR);
    const sampleIndices = quantizedBeats.map((t) => Math.floor(t * LINKSEG_SR));

    // Edge pad (np.pad mode='edge')
    const len = wave22k.length;
    const padded = new Float32Array(len + 2 * LINKSEG_PAD);
    padded.fill(wave22k[0] ?? 0, 0, LINKSEG_PAD);
    padded.set(wave22k, LINKSEG_PAD);
    padded.fill(wave22k[len - 1] ?? 0, LINKSEG_PAD + len);

    const maxStart = padded.length - LINKSEG_WIN_SAMPLES;
    const windows: Float32Array[] = [];
    for (const idx of sampleIndices) {
      const clamped = Math.max(0, Math.min(maxStart, idx));
      windows.push(padded.subarray(clamped, clamped + LINKSEG_WIN_SAMPLES));
    }

    return { beatTimes: quantizedBeats, windows };
  }

  private getHann1024(): Float64Array {
    if (!this.hann1024) {
      const w = new Float64Array(LINKSEG_N_FFT);
      for (let n = 0; n < LINKSEG_N_FFT; n++) {
        w[n] = 0.5 * (1 - Math.cos((2 * Math.PI * n) / LINKSEG_N_FFT));
      }
      this.hann1024 = w;
    }
    return this.hann1024;
  }

  private getMelFilterbank(): Float32Array[] {
    if (this.melFb) return this.melFb;

    const nFreqs = LINKSEG_N_FFT / 2 + 1; // 513
    const fMin = 0;
    const fMax = LINKSEG_SR / 2; // 11025
    const hzToMel = (f: number) => 2595 * Math.log10(1 + f / 700);
    const melToHz = (m: number) => 700 * (Math.pow(10, m / 2595) - 1);

    const mMin = hzToMel(fMin);
    const mMax = hzToMel(fMax);
    const fPts: number[] = [];
    for (let i = 0; i < LINKSEG_N_MELS + 2; i++) {
      fPts.push(melToHz(mMin + ((mMax - mMin) * i) / (LINKSEG_N_MELS + 1)));
    }

    const fb: Float32Array[] = [];
    for (let m = 0; m < LINKSEG_N_MELS; m++) {
      const row = new Float32Array(nFreqs);
      const fLeft = fPts[m];
      const fCenter = fPts[m + 1];
      const fRight = fPts[m + 2];
      for (let b = 0; b < nFreqs; b++) {
        const freq = (b * LINKSEG_SR) / LINKSEG_N_FFT;
        const down = (freq - fLeft) / (fCenter - fLeft);
        const up = (fRight - freq) / (fRight - fCenter);
        row[b] = Math.max(0, Math.min(down, up));
      }
      fb.push(row);
    }

    this.melFb = fb;
    return fb;
  }

  private getTwiddles1024(): { wr: Float64Array; wi: Float64Array } {
    if (this.twiddle1024) return this.twiddle1024;
    const n = LINKSEG_N_FFT;
    const wr = new Float64Array(n);
    const wi = new Float64Array(n);
    let off = 0;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = (-2 * Math.PI) / size;
      for (let k = 0; k < half; k++) {
        wr[off + k] = Math.cos(step * k);
        wi[off + k] = Math.sin(step * k);
      }
      off += half;
    }
    this.twiddle1024 = { wr, wi };
    return this.twiddle1024;
  }

  private fft1024InPlace(buf: Float32Array): void {
    const n = LINKSEG_N_FFT;
    let j = 0;
    for (let i = 0; i < n; i++) {
      if (i < j) {
        const a = i << 1;
        const b = j << 1;
        let t = buf[a];
        buf[a] = buf[b];
        buf[b] = t;
        t = buf[a + 1];
        buf[a + 1] = buf[b + 1];
        buf[b + 1] = t;
      }
      let m = n >> 1;
      while (m >= 1 && j >= m) {
        j -= m;
        m >>= 1;
      }
      j += m;
    }

    const { wr, wi } = this.getTwiddles1024();
    let off = 0;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      for (let i = 0; i < n; i += size) {
        for (let k = 0; k < half; k++) {
          const wrk = wr[off + k];
          const wik = wi[off + k];
          const aIdx = (i + k) << 1;
          const bIdx = (i + k + half) << 1;
          const tr = buf[bIdx] * wrk - buf[bIdx + 1] * wik;
          const ti = buf[bIdx] * wik + buf[bIdx + 1] * wrk;
          buf[bIdx] = buf[aIdx] - tr;
          buf[bIdx + 1] = buf[aIdx + 1] - ti;
          buf[aIdx] += tr;
          buf[aIdx + 1] += ti;
        }
      }
      off += half;
    }
  }

  private computeMelWindows(windows: Float32Array[]): Float32Array {
    const nWin = windows.length;
    const stride = LINKSEG_N_MELS * LINKSEG_MEL_FRAMES; // 4096
    const out = new Float32Array(nWin * stride);

    const hann = this.getHann1024();
    const fb = this.getMelFilterbank();
    const centerPad = LINKSEG_N_FFT / 2; // 512
    const nBins = LINKSEG_N_FFT / 2 + 1; // 513
    const padded = new Float32Array(LINKSEG_WIN_SAMPLES + 2 * centerPad);
    const fftBuf = new Float32Array(2 * LINKSEG_N_FFT);
    const power = new Float32Array(nBins);
    const amin = 1e-10;

    for (let wIdx = 0; wIdx < nWin; wIdx++) {
      const win = windows[wIdx];
      const winLen = win.length;

      // Reflect pad
      for (let k = 0; k < centerPad; k++) {
        padded[k] = win[centerPad - k];
      }
      padded.set(win, centerPad);
      for (let k = 0; k < centerPad; k++) {
        padded[centerPad + winLen + k] = win[winLen - 2 - k];
      }

      const dstOffset = wIdx * stride;
      for (let t = 0; t < LINKSEG_MEL_FRAMES; t++) {
        const start = t * LINKSEG_HOP;
        for (let n = 0; n < LINKSEG_N_FFT; n++) {
          fftBuf[n << 1] = padded[start + n] * hann[n];
          fftBuf[(n << 1) + 1] = 0;
        }
        this.fft1024InPlace(fftBuf);

        for (let b = 0; b < nBins; b++) {
          const re = fftBuf[b << 1];
          const im = fftBuf[(b << 1) + 1];
          power[b] = re * re + im * im;
        }

        for (let m = 0; m < LINKSEG_N_MELS; m++) {
          const fbRow = fb[m];
          let acc = 0;
          for (let b = 0; b < nBins; b++) {
            acc += fbRow[b] * power[b];
          }
          out[dstOffset + m * LINKSEG_MEL_FRAMES + t] = 10 * Math.log10(Math.max(acc, amin));
        }
      }
    }

    return out;
  }

  // =========================================================================
  // LinkSeg post-processing (peak picking + majority-vote segment labels)
  // =========================================================================

  private decodeLinkSeg(
    bound: Float32Array,
    label: Float32Array,
    beatTimes: number[],
    duration: number,
    peakWindowSeconds: number,
    tau: number
  ): NeuralStructureSegment[] {
    if (beatTimes.length < 2 || bound.length === 0) return [];

    const mid: number[] = [];
    for (let i = 0; i < beatTimes.length - 1; i++) {
      mid.push((beatTimes[i] + beatTimes[i + 1]) / 2);
    }

    const peaks: number[] = [];
    for (let i = 1; i < bound.length - 1; i++) {
      let limitLeft = 0;
      for (let k = i; k > 0; k--) {
        if (mid[i] - mid[k] > peakWindowSeconds) {
          limitLeft = k - 1;
          break;
        }
      }
      let limitRight = mid.length - 1;
      for (let k = i; k < mid.length; k++) {
        if (mid[k] - mid[i] > peakWindowSeconds) {
          limitRight = k - 1;
          break;
        }
      }

      let maxLeft = -Infinity;
      for (let j = i - 1; j > limitLeft; j--) {
        if (bound[j] > maxLeft) maxLeft = bound[j];
      }
      if (maxLeft === -Infinity) maxLeft = 0;

      let maxRight = -Infinity;
      for (let j = i + 1; j < limitRight; j++) {
        if (bound[j] > maxRight) maxRight = bound[j];
      }
      if (maxRight === -Infinity) maxRight = 10;

      if (maxLeft < bound[i] && bound[i] > maxRight && bound[i] > tau) {
        peaks.push(i);
      }
    }

    const idxs = peaks.length > 0 ? [0, ...peaks, mid.length - 1] : [0, mid.length - 1];
    const times = [0, ...peaks.map((i) => mid[i]), duration];
    const nClasses = 7;

    const segments: NeuralStructureSegment[] = [];
    for (let s = 0; s < idxs.length - 1; s++) {
      const left = idxs[s];
      const right = idxs[s + 1];
      const counts = new Map<number, number>();
      for (let r = left; r < right; r++) {
        let best = 0;
        let bestVal = label[r * nClasses];
        for (let c = 1; c < nClasses; c++) {
          const v = label[r * nClasses + c];
          if (v > bestVal) {
            bestVal = v;
            best = c;
          }
        }
        counts.set(best, (counts.get(best) ?? 0) + 1);
      }

      let bestCls = 1; // default verse
      let bestCount = -1;
      for (const [cls, cnt] of counts.entries()) {
        if (cnt > bestCount || (cnt === bestCount && cls < bestCls)) {
          bestCount = cnt;
          bestCls = cls;
        }
      }

      segments.push({
        startSec: times[s],
        endSec: times[s + 1],
        label: LINKSEG_LABELS[bestCls] ?? 'verse'
      });
    }

    return segments;
  }
}
