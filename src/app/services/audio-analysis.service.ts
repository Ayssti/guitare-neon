import { inject, Injectable } from '@angular/core';
import { ChordAlternative, SongMeasure } from '../models/music.models';
import { UiLang } from './i18n.service';
import {
  CREMA_LABELS,
  CremaNeuralOutput,
  CremaQuality,
  LinkSegLabel,
  NeuralAudioAnalysisService,
  NeuralStructureSegment
} from './neural-audio-analysis.service';

export interface AudioAnalysisOptions {
  fixedBpm?: number;
  fixedOffsetSec?: number;
  fixedKeyRoot?: string;
  fixedScaleId?: string;
  beatsPerMeasure?: number;
  uiLang?: UiLang;
  onProgress?: (status: string) => void;
}

export interface AudioAnalysisResult {
  bpm: number;
  exactBpm: number;
  duration: number;
  offsetSec: number;
  keyRoot: string;
  scaleId: string;
  measures: SongMeasure[];
}

interface ChordTemplate {
  rootPc: number;
  quality: 'maj' | 'min' | '7' | 'm7';
  symbol: string;
  pitchClasses: number[];
  vector: Float32Array;
  isSeventh: boolean;
}

// Profils de tonalité Krumhansl-Kessler
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

const SHARP_ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const MAJOR_ROOT_SPELLING = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR_ROOT_SPELLING = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const FLAT_MAJOR_KEYS = new Set([1, 3, 5, 8, 10]);
const FLAT_MINOR_KEYS = new Set([0, 2, 3, 5, 7, 10]);

@Injectable({ providedIn: 'root' })
export class AudioAnalysisService {
  private readonly neural = inject(NeuralAudioAnalysisService);

  // FFT 8192 à ~11025 Hz -> ~1.35 Hz/bin : résout proprement chaque demi-ton de la basse dès 41 Hz (Mi1)
  private readonly fftSize = 8192;
  private readonly hannWindow = this.buildHannWindow(this.fftSize);

  async analyzeAudio(arrayBuffer: ArrayBuffer, options: AudioAnalysisOptions = {}): Promise<AudioAnalysisResult> {
    const report = options.onProgress ?? (() => {});
    const beatsPerMeasure = options.beatsPerMeasure ?? 4;
    const isFr = (options.uiLang ?? 'fr') === 'fr';

    report(isFr ? 'Décodage du fichier audio…' : 'Decoding audio file…');
    await this.yieldToUi();

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const decodeCtx = new AudioCtx();
    let audioBuffer: AudioBuffer;
    try {
      audioBuffer = await decodeCtx.decodeAudioData(arrayBuffer.slice(0));
    } finally {
      await decodeCtx.close().catch(() => {});
    }

    const duration = audioBuffer.duration;
    const mono44k = this.extractMonoAtRate(audioBuffer, 44100);
    const mono22k = this.downsampleBy2(mono44k);
    const mono11k = this.downsampleBy2(mono22k);

    report(isFr ? 'Détection du tempo (BPM) et du premier temps…' : 'Detecting tempo (BPM) and first beat…');
    await this.yieldToUi();

    const tempoInfo = this.detectTempoAndOffset(mono11k, 11025, options.fixedBpm);
    const exactBpm = options.fixedBpm ? options.fixedBpm : tempoInfo.exactBpm;
    const bpm = Math.round(exactBpm);
    const offsetSec = options.fixedOffsetSec !== undefined ? options.fixedOffsetSec : tempoInfo.offsetSec;

    // Try ONNX Deep Learning pipeline (CREMA chords + LinkSeg structure), fallback seamlessly to DSP
    try {
      const neuralResult = await this.analyzeWithNeuralModels(
        mono44k,
        mono22k,
        duration,
        exactBpm,
        offsetSec,
        options.fixedOffsetSec !== undefined,
        tempoInfo.onset,
        tempoInfo.envRate,
        beatsPerMeasure,
        report,
        isFr,
        options.fixedKeyRoot,
        options.fixedScaleId
      );

      return {
        bpm: Math.round(neuralResult.exactBpm),
        exactBpm: Math.round(neuralResult.exactBpm * 100) / 100,
        duration,
        offsetSec: neuralResult.offsetSec,
        keyRoot: neuralResult.keyRoot,
        scaleId: neuralResult.scaleId,
        measures: neuralResult.measures
      };
    } catch (err) {
      console.warn('[AudioAnalysis] ONNX neural pipeline unavailable, falling back to DSP:', err);
    }

    report(isFr ? 'Analyse basse + harmonique et détection des accords…' : 'Bass & harmonic analysis and chord detection…');
    await this.yieldToUi();

    const { keyRoot, scaleId, measures } = await this.detectKeyAndChords(
      mono11k,
      11025,
      duration,
      exactBpm,
      offsetSec,
      beatsPerMeasure,
      tempoInfo.onset,
      tempoInfo.envRate,
      report,
      isFr,
      options.fixedKeyRoot,
      options.fixedScaleId
    );

    return {
      bpm,
      exactBpm: Math.round(exactBpm * 10) / 10,
      duration,
      offsetSec,
      keyRoot,
      scaleId,
      measures
    };
  }

  /**
   * Point d'entrée pur DSP sur échantillons mono (testable directement hors navigateur).
   */
  async analyzeMonoSamples(
    samples: Float32Array,
    sampleRate: number,
    duration: number,
    options: AudioAnalysisOptions = {}
  ): Promise<AudioAnalysisResult> {
    const report = options.onProgress ?? (() => {});
    const beatsPerMeasure = options.beatsPerMeasure ?? 4;
    const isFr = (options.uiLang ?? 'fr') === 'fr';

    report(isFr ? 'Détection du tempo (BPM) et du premier temps…' : 'Detecting tempo (BPM) and first beat…');
    await this.yieldToUi();

    const tempoInfo = this.detectTempoAndOffset(samples, sampleRate, options.fixedBpm);
    const exactBpm = options.fixedBpm ? options.fixedBpm : tempoInfo.exactBpm;
    const bpm = Math.round(exactBpm);
    const offsetSec = options.fixedOffsetSec !== undefined ? options.fixedOffsetSec : tempoInfo.offsetSec;

    report(isFr ? 'Analyse basse + harmonique et détection des accords…' : 'Bass & harmonic analysis and chord detection…');
    await this.yieldToUi();

    const { keyRoot, scaleId, measures } = await this.detectKeyAndChords(
      samples,
      sampleRate,
      duration,
      exactBpm,
      offsetSec,
      beatsPerMeasure,
      tempoInfo.onset,
      tempoInfo.envRate,
      report,
      isFr,
      options.fixedKeyRoot,
      options.fixedScaleId
    );

    return {
      bpm,
      exactBpm: Math.round(exactBpm * 10) / 10,
      duration,
      offsetSec,
      keyRoot,
      scaleId,
      measures
    };
  }

  private yieldToUi(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 0));
  }

  private extractMonoAtRate(buffer: AudioBuffer, targetRate: number): Float32Array {
    const numChannels = buffer.numberOfChannels;
    const srcLen = buffer.length;
    const srcRate = buffer.sampleRate;

    const channels: Float32Array[] = [];
    for (let c = 0; c < numChannels; c++) {
      channels.push(buffer.getChannelData(c));
    }

    const invCh = 1 / numChannels;
    const monoSrc = new Float32Array(srcLen);
    if (numChannels === 1) {
      monoSrc.set(channels[0]);
    } else {
      for (let i = 0; i < srcLen; i++) {
        let sum = 0;
        for (let c = 0; c < numChannels; c++) sum += channels[c][i];
        monoSrc[i] = sum * invCh;
      }
    }

    if (Math.abs(srcRate - targetRate) < 1) {
      return monoSrc;
    }

    const ratio = targetRate / srcRate;
    const outLen = Math.max(1, Math.round(srcLen * ratio));
    const resampled = new Float32Array(outLen);
    const invRatio = srcRate / targetRate;
    for (let i = 0; i < outLen; i++) {
      const pos = i * invRatio;
      const i0 = Math.floor(pos);
      const i1 = Math.min(i0 + 1, srcLen - 1);
      const frac = pos - i0;
      resampled[i] = monoSrc[i0] * (1 - frac) + monoSrc[i1] * frac;
    }
    return resampled;
  }

  private downsampleBy2(samples: Float32Array): Float32Array {
    const dstLen = Math.floor(samples.length / 2);
    const out = new Float32Array(dstLen);
    for (let i = 0; i < dstLen; i++) {
      out[i] = 0.5 * (samples[i * 2] + samples[i * 2 + 1]);
    }
    return out;
  }

  private async analyzeWithNeuralModels(
    mono44k: Float32Array,
    mono22k: Float32Array,
    duration: number,
    initialExactBpm: number,
    initialOffsetSec: number,
    isFixedOffset: boolean,
    onset: Float32Array,
    envRate: number,
    beatsPerMeasure: number,
    report: (status: string) => void,
    isFr: boolean,
    fixedKeyRoot?: string,
    fixedScaleId?: string
  ): Promise<{ keyRoot: string; scaleId: string; exactBpm: number; offsetSec: number; measures: SongMeasure[] }> {
    report(isFr ? 'Analyse neuronale des accords (CREMA)…' : 'Neural chord recognition (CREMA)…');
    await this.yieldToUi();
    const crema = await this.neural.analyzeChordsNeural(mono44k);

    interface BarBound {
      startSec: number;
      midSec: number;
      endSec: number;
    }

    let beatTimes: number[];
    let barBounds: BarBound[];
    let exactBpm = initialExactBpm;
    let offsetSec = initialOffsetSec;

    if (isFixedOffset) {
      const beatSec = 60 / exactBpm;
      const measureDur = beatSec * beatsPerMeasure;
      const count = Math.max(1, Math.min(200, Math.round(Math.max(measureDur, duration - offsetSec) / measureDur)));
      beatTimes = [];
      for (let t = Math.max(0, offsetSec); t < duration; t += beatSec) beatTimes.push(t);
      barBounds = [];
      for (let m = 0; m < count; m++) {
        const startSec = offsetSec + m * measureDur;
        const endSec = Math.min(duration, startSec + measureDur);
        barBounds.push({ startSec, midSec: startSec + (endSec - startSec) * 0.5, endSec });
      }
    } else {
      // Dynamic Programming Beat Tracker (Ellis 2007) over onset + CREMA harmonic flux:
      // tracks real tempo drift across the whole song so measures never drift out of sync!
      const tracked = this.trackBeatsDynamic(onset, envRate, crema, initialExactBpm, initialOffsetSec, duration);
      if (tracked.beats.length >= beatsPerMeasure * 2) {
        beatTimes = tracked.beats;
        exactBpm = tracked.medianBpm;
        const downbeatPhase = this.selectDownbeatPhaseOnBeats(crema, beatTimes, beatsPerMeasure, duration, onset, envRate);
        const avgBeatSec = 60 / exactBpm;
        barBounds = [];
        for (let b = downbeatPhase; b < beatTimes.length && barBounds.length < 200; b += beatsPerMeasure) {
          const startSec = beatTimes[b];
          const midIdx = b + Math.floor(beatsPerMeasure / 2);
          const endIdx = b + beatsPerMeasure;
          const endSec = endIdx < beatTimes.length
            ? beatTimes[endIdx]
            : Math.min(duration, startSec + avgBeatSec * beatsPerMeasure);
          if (endSec - startSec < avgBeatSec * 1.2) break;
          const midSec = midIdx < beatTimes.length && beatTimes[midIdx] < endSec
            ? beatTimes[midIdx]
            : startSec + (endSec - startSec) * 0.5;
          barBounds.push({ startSec, midSec, endSec });
        }
        offsetSec = barBounds.length > 0 ? Math.max(0, Math.round(barBounds[0].startSec * 100) / 100) : initialOffsetSec;
      } else {
        const beatSec = 60 / exactBpm;
        const measureDur = beatSec * beatsPerMeasure;
        offsetSec = this.refineDownbeatOffsetWithCrema(
          crema,
          initialOffsetSec,
          beatSec,
          beatsPerMeasure,
          duration,
          onset,
          envRate
        );
        const count = Math.max(1, Math.min(200, Math.round(Math.max(measureDur, duration - offsetSec) / measureDur)));
        beatTimes = [];
        for (let t = Math.max(0, offsetSec); t < duration; t += beatSec) beatTimes.push(t);
        barBounds = [];
        for (let m = 0; m < count; m++) {
          const startSec = offsetSec + m * measureDur;
          const endSec = Math.min(duration, startSec + measureDur);
          barBounds.push({ startSec, midSec: startSec + (endSec - startSec) * 0.5, endSec });
        }
      }
    }

    const measureCount = barBounds.length;

    const detectedKey = fixedKeyRoot && fixedScaleId
      ? this.resolveFixedKey(fixedKeyRoot, fixedScaleId)
      : this.estimateKeyFromNeural(crema);

    const preferFlats = detectedKey.scaleId === 'natural_minor'
      ? FLAT_MINOR_KEYS.has(detectedKey.rootPc)
      : FLAT_MAJOR_KEYS.has(detectedKey.rootPc);

    // Build half-measure & full-measure log-likelihoods over the 168 playable CREMA classes
    const validClassIndices: number[] = [];
    for (let c = 0; c < CREMA_LABELS.length; c++) {
      if (!CREMA_LABELS[c].isNoChord && !CREMA_LABELS[c].isUnknown) {
        validClassIndices.push(c);
      }
    }
    const numValid = validClassIndices.length; // 168
    const priors = this.buildNeuralChordPriors(validClassIndices, detectedKey.rootPc, detectedKey.scaleId);
    const nIdx = CREMA_LABELS.findIndex(l => l.isNoChord);

    const halfCount = measureCount * 2;
    const halfScores: Float32Array[] = [];
    const fullScores: Float32Array[] = [];
    const measureChromas: Float32Array[] = [];
    const measureEnergies: number[] = [];

    const avgTag = new Float32Array(170);
    const avgRoot = new Float32Array(12);
    const avgBass = new Float32Array(12);

    const scoreWindow = (tStart: number, tEnd: number): { scores: Float32Array; chroma: Float32Array; confidence: number } => {
      const span = Math.max(0.05, tEnd - tStart);
      const innerStart = tStart + span * 0.08;
      const innerEnd = tEnd - span * 0.08;
      const f0 = Math.max(0, Math.round(innerStart * crema.frameRate));
      const f1 = Math.min(crema.numFrames, Math.max(f0 + 1, Math.round(innerEnd * crema.frameRate)));

      avgTag.fill(0);
      avgRoot.fill(0);
      avgBass.fill(0);
      const chroma = new Float32Array(12);
      let weightSum = 0;

      for (let f = f0; f < f1; f++) {
        const tagBase = f * 170;
        const pitchBase = f * 12;
        const rootBase = f * 13;
        const bassBase = f * 13;
        const noChordP = nIdx >= 0 ? crema.chordTag[tagBase + nIdx] : 0;
        const w = Math.max(0.04, 1 - noChordP * 0.85);
        weightSum += w;

        for (let pc = 0; pc < 12; pc++) {
          chroma[pc] += crema.chordPitch[pitchBase + pc] * w;
          avgRoot[pc] += crema.chordRoot[rootBase + pc] * w;
          avgBass[pc] += crema.chordBass[bassBase + pc] * w;
        }
        for (let c = 0; c < 170; c++) {
          avgTag[c] += crema.chordTag[tagBase + c] * w;
        }
      }

      const invW = weightSum > 0 ? 1 / weightSum : 1;
      for (let pc = 0; pc < 12; pc++) {
        chroma[pc] *= invW;
        avgRoot[pc] *= invW;
        avgBass[pc] *= invW;
      }

      // Log of mean probabilities (robust against single noisy vocal/transient frames)
      const scores = new Float32Array(numValid);
      for (let k = 0; k < numValid; k++) {
        const cls = validClassIndices[k];
        const info = CREMA_LABELS[cls];
        const pTag = Math.max(1e-5, avgTag[cls] * invW);
        const pRoot = Math.max(1e-4, avgRoot[info.rootPc]);
        const pBass = Math.max(1e-4, avgBass[info.rootPc]);
        scores[k] = Math.log(pTag) + 0.18 * Math.log(pRoot) + 0.08 * Math.log(pBass) + priors[k];
      }

      const avgActive = f1 > f0 ? weightSum / (f1 - f0) : 0;
      return { scores, chroma, confidence: avgActive };
    };

    for (let m = 0; m < measureCount; m++) {
      const bar = barBounds[m];
      const full = scoreWindow(bar.startSec, bar.endSec);
      const firstHalf = scoreWindow(bar.startSec, bar.midSec);
      const secondHalf = scoreWindow(bar.midSec, bar.endSec);

      fullScores.push(full.scores);
      halfScores.push(firstHalf.scores, secondHalf.scores);
      measureChromas.push(full.chroma);
      measureEnergies.push(full.confidence);
    }

    // Viterbi decoding over half-measure sequence for smooth harmonic progression
    const dp = new Float32Array(numValid);
    const nextDp = new Float32Array(numValid);
    const backptr: Int16Array[] = [];

    for (let k = 0; k < numValid; k++) {
      dp[k] = halfScores[0][k];
    }

    for (let s = 1; s < halfCount; s++) {
      const bp = new Int16Array(numValid);
      const isSecondHalfOfBar = s % 2 === 1;
      // Stronger stickiness within the same measure than across barlines
      const sameChordBonus = isSecondHalfOfBar ? 0.78 : 0.28;
      const sameRootBonus = isSecondHalfOfBar ? 0.30 : 0.10;

      let globalBestScore = -Infinity;
      let globalBestIdx = 0;
      for (let prev = 0; prev < numValid; prev++) {
        if (dp[prev] > globalBestScore) {
          globalBestScore = dp[prev];
          globalBestIdx = prev;
        }
      }

      const bestByRoot = new Float32Array(12).fill(-Infinity);
      const bestIdxByRoot = new Int16Array(12).fill(0);
      for (let prev = 0; prev < numValid; prev++) {
        const rpc = CREMA_LABELS[validClassIndices[prev]].rootPc;
        if (dp[prev] > bestByRoot[rpc]) {
          bestByRoot[rpc] = dp[prev];
          bestIdxByRoot[rpc] = prev;
        }
      }

      const emit = halfScores[s];
      for (let cur = 0; cur < numValid; cur++) {
        let bestPrevScore = globalBestScore;
        let bestPrev = globalBestIdx;

        const curRoot = CREMA_LABELS[validClassIndices[cur]].rootPc;
        const rootCandidate = bestByRoot[curRoot] + sameRootBonus;
        if (rootCandidate > bestPrevScore) {
          bestPrevScore = rootCandidate;
          bestPrev = bestIdxByRoot[curRoot];
        }

        const selfCandidate = dp[cur] + sameChordBonus;
        if (selfCandidate > bestPrevScore) {
          bestPrevScore = selfCandidate;
          bestPrev = cur;
        }

        nextDp[cur] = bestPrevScore + emit[cur];
        bp[cur] = bestPrev;
      }

      dp.set(nextDp);
      backptr.push(bp);
    }

    const halfPath = new Int16Array(halfCount);
    let endBest = 0;
    for (let k = 1; k < numValid; k++) {
      if (dp[k] > dp[endBest]) endBest = k;
    }
    halfPath[halfCount - 1] = endBest;
    for (let s = halfCount - 2; s >= 0; s--) {
      halfPath[s] = backptr[s][halfPath[s + 1]];
    }

    // Decide 1 chord per bar or 2 clean half-bar entries (beats: 2 each) + Top-3 CREMA alternatives
    const extractTopAlternatives = (scores: Float32Array, chosenSymbol: string): ChordAlternative[] => {
      // Softmax over log-scores to obtain calibrated relative probabilities
      let maxS = -Infinity;
      for (let k = 0; k < numValid; k++) {
        if (scores[k] > maxS) maxS = scores[k];
      }
      const probs = new Float32Array(numValid);
      let sumP = 0;
      for (let k = 0; k < numValid; k++) {
        const p = Math.exp(Math.max(-20, scores[k] - maxS));
        probs[k] = p;
        sumP += p;
      }
      const invSum = sumP > 0 ? 1 / sumP : 1;

      const bySymbol = new Map<string, number>();
      for (let k = 0; k < numValid; k++) {
        const sym = this.formatCremaChord(validClassIndices[k], preferFlats);
        bySymbol.set(sym, (bySymbol.get(sym) ?? 0) + probs[k] * invSum);
      }

      const ranked = Array.from(bySymbol.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([chord, prob]) => ({
          chord,
          confidence: Math.max(1, Math.round(prob * 100))
        }));

      if (!ranked.some(r => r.chord === chosenSymbol)) {
        const chosenProb = bySymbol.get(chosenSymbol) ?? 0.05;
        ranked.unshift({ chord: chosenSymbol, confidence: Math.max(1, Math.round(chosenProb * 100)) });
        if (ranked.length > 3) ranked.pop();
      }
      return ranked;
    };

    interface BarChordPlan {
      primaryIdx: number;
      chords: { symbol: string; beats: number; startSec: number; endSec: number; alternatives: ChordAlternative[] }[];
    }

    const measureChordIdx = new Int16Array(measureCount);
    const barPlans: BarChordPlan[] = [];
    const halfBeats = Math.max(1, Math.floor(beatsPerMeasure / 2));
    const remBeats = Math.max(1, beatsPerMeasure - halfBeats);

    for (let m = 0; m < measureCount; m++) {
      const bar = barBounds[m];
      const k1 = halfPath[m * 2];
      const k2 = halfPath[m * 2 + 1];

      if (k1 === k2) {
        const sym = this.formatCremaChord(validClassIndices[k1], preferFlats);
        measureChordIdx[m] = k1;
        barPlans.push({
          primaryIdx: k1,
          chords: [{
            symbol: sym,
            beats: beatsPerMeasure,
            startSec: bar.startSec,
            endSec: bar.endSec,
            alternatives: extractTopAlternatives(fullScores[m], sym)
          }]
        });
        continue;
      }

      const fScores = fullScores[m];
      let bestFull = k1;
      for (let k = 0; k < numValid; k++) {
        if (fScores[k] > fScores[bestFull]) bestFull = k;
      }

      const splitScore = 0.5 * (halfScores[m * 2][k1] + halfScores[m * 2 + 1][k2]);
      const singleScore = fScores[bestFull];
      const sym1 = this.formatCremaChord(validClassIndices[k1], preferFlats);
      const sym2 = this.formatCremaChord(validClassIndices[k2], preferFlats);

      if (sym1 !== sym2 && splitScore - singleScore > 0.42) {
        measureChordIdx[m] = k1;
        barPlans.push({
          primaryIdx: k1,
          chords: [
            {
              symbol: sym1,
              beats: halfBeats,
              startSec: bar.startSec,
              endSec: bar.midSec,
              alternatives: extractTopAlternatives(halfScores[m * 2], sym1)
            },
            {
              symbol: sym2,
              beats: remBeats,
              startSec: bar.midSec,
              endSec: bar.endSec,
              alternatives: extractTopAlternatives(halfScores[m * 2 + 1], sym2)
            }
          ]
        });
      } else {
        const sym = this.formatCremaChord(validClassIndices[bestFull], preferFlats);
        measureChordIdx[m] = bestFull;
        barPlans.push({
          primaryIdx: bestFull,
          chords: [{
            symbol: sym,
            beats: beatsPerMeasure,
            startSec: bar.startSec,
            endSec: bar.endSec,
            alternatives: extractTopAlternatives(fScores, sym)
          }]
        });
      }
    }

    // Neural song structure (LinkSeg ISMIR 2024) using exact tracked beats
    report(isFr ? 'Analyse neuronale de la structure (LinkSeg)…' : 'Neural song structure analysis (LinkSeg)…');
    await this.yieldToUi();

    let sectionLabels: Map<number, string>;
    try {
      const neuralSegments = await this.neural.analyzeStructureNeural(mono22k, beatTimes, duration);
      sectionLabels = this.mapLinkSegSectionsToMeasures(
        neuralSegments,
        barBounds,
        isFr
      );
      if (sectionLabels.size === 0) {
        sectionLabels = this.detectSongStructure(measureChromas, measureEnergies, measureChordIdx, isFr);
      }
    } catch (structErr) {
      console.warn('[AudioAnalysis] LinkSeg structure unavailable, using harmonic structure fallback:', structErr);
      sectionLabels = this.detectSongStructure(measureChromas, measureEnergies, measureChordIdx, isFr);
    }

    const baseId = `m-nn-${Date.now()}`;
    const measures: SongMeasure[] = [];
    for (let m = 0; m < measureCount; m++) {
      const section = sectionLabels.get(m);
      const plan = barPlans[m];
      for (let sub = 0; sub < plan.chords.length; sub++) {
        const entry = plan.chords[sub];
        const isFirstOverall = m === 0 && sub === 0;
        measures.push({
          id: `${baseId}-${m}-${sub}`,
          chord: entry.symbol,
          beats: entry.beats,
          startSec: Math.round(entry.startSec * 1000) / 1000,
          endSec: Math.round(entry.endSec * 1000) / 1000,
          alternatives: entry.alternatives,
          ...(isFirstOverall ? { keyRoot: detectedKey.keyRoot, keyScaleId: detectedKey.scaleId } : {}),
          ...(sub === 0 && section ? { section } : {})
        });
      }
    }

    return {
      keyRoot: detectedKey.keyRoot,
      scaleId: detectedKey.scaleId,
      exactBpm,
      offsetSec,
      measures
    };
  }

  /**
   * Ellis (2007) Dynamic Programming Beat Tracker fused with CREMA harmonic root flux.
   * Follows real human tempo drift cleanly across the entire song while staying locked near `approxBpm`.
   */
  private trackBeatsDynamic(
    onset: Float32Array,
    envRate: number,
    crema: CremaNeuralOutput,
    approxBpm: number,
    initialOffsetSec: number,
    duration: number
  ): { beats: number[]; medianBpm: number } {
    const n = onset.length;
    const period = (60 * envRate) / approxBpm;
    if (n < Math.ceil(period * 6)) {
      return { beats: [], medianBpm: approxBpm };
    }

    // Normalize rhythmic onset envelope
    let maxOnset = 1e-6;
    for (let i = 0; i < n; i++) {
      if (onset[i] > maxOnset) maxOnset = onset[i];
    }
    const combined = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      combined[i] = onset[i] / maxOnset;
    }

    // Project CREMA frame-to-frame root change flux onto the onset timeline (helps drumless intros/breakdowns)
    if (crema.numFrames > 2) {
      const crFr = crema.frameRate;
      const nIdx = CREMA_LABELS.findIndex(l => l.isNoChord);
      for (let f = 1; f < crema.numFrames; f++) {
        const noP = nIdx >= 0 ? Math.max(crema.chordTag[f * 170 + nIdx], crema.chordTag[(f - 1) * 170 + nIdx]) : 0;
        const active = Math.max(0, 1 - noP);
        if (active < 0.2) continue;
        let diff = 0;
        const b1 = f * 13;
        const b0 = (f - 1) * 13;
        for (let r = 0; r < 12; r++) diff += Math.abs(crema.chordRoot[b1 + r] - crema.chordRoot[b0 + r]);
        const flux = Math.min(1, diff * 0.5) * active;
        const envIdx = Math.round((f / crFr) * envRate);
        if (envIdx >= 1 && envIdx < n - 1) {
          combined[envIdx - 1] += flux * 0.2;
          combined[envIdx] += flux * 0.45;
          combined[envIdx + 1] += flux * 0.2;
        }
      }
    }

    // Light 3-tap smoothing
    const smooth = new Float32Array(n);
    for (let i = 1; i < n - 1; i++) {
      smooth[i] = 0.25 * combined[i - 1] + 0.5 * combined[i] + 0.25 * combined[i + 1];
    }

    const minStep = Math.max(4, Math.round(period * 0.68));
    const maxStep = Math.min(n - 1, Math.round(period * 1.42));
    const tightness = 140;

    // Precompute transition penalty table for dt in [minStep..maxStep]
    const pen = new Float32Array(maxStep + 1);
    for (let dt = minStep; dt <= maxStep; dt++) {
      const logRatio = Math.log(dt / period);
      pen[dt] = -tightness * logRatio * logRatio;
    }

    const startFrame = Math.max(0, Math.floor(Math.max(0, initialOffsetSec - 0.5 * (60 / approxBpm)) * envRate));
    const cumScore = new Float32Array(n);
    const backlink = new Int32Array(n).fill(-1);

    for (let t = startFrame; t < n; t++) {
      const local = smooth[t];
      const lo = Math.max(startFrame, t - maxStep);
      const hi = t - minStep;
      if (hi < lo) {
        cumScore[t] = local;
        backlink[t] = -1;
        continue;
      }

      let bestVal = -Infinity;
      let bestPrev = -1;
      for (let prev = lo; prev <= hi; prev++) {
        const v = cumScore[prev] + pen[t - prev];
        if (v > bestVal) {
          bestVal = v;
          bestPrev = prev;
        }
      }

      if (bestVal > 0) {
        cumScore[t] = local + bestVal;
        backlink[t] = bestPrev;
      } else {
        cumScore[t] = local;
        backlink[t] = -1;
      }
    }

    // Backtrack from best ending beat near the end of the track
    const tailStart = Math.max(startFrame, n - Math.ceil(period * 2.5));
    let endIdx = n - 1;
    let bestEnd = -Infinity;
    for (let t = tailStart; t < n; t++) {
      if (cumScore[t] > bestEnd) {
        bestEnd = cumScore[t];
        endIdx = t;
      }
    }

    const beatsRev: number[] = [];
    let cur = endIdx;
    while (cur >= 0) {
      const sec = cur / envRate;
      if (sec <= duration) beatsRev.push(sec);
      cur = backlink[cur];
    }
    beatsRev.reverse();

    if (beatsRev.length < 4) {
      return { beats: [], medianBpm: approxBpm };
    }

    // Compute median inter-beat interval for accurate global BPM display
    const ibis: number[] = [];
    for (let i = 1; i < beatsRev.length; i++) {
      const dt = beatsRev[i] - beatsRev[i - 1];
      if (dt > 0.2 && dt < 1.5) ibis.push(dt);
    }
    ibis.sort((a, b) => a - b);
    const medianIbi = ibis.length > 0 ? ibis[Math.floor(ibis.length / 2)] : 60 / approxBpm;
    const medianBpm = Math.max(60, Math.min(190, 60 / medianIbi));

    return { beats: beatsRev, medianBpm };
  }

  /**
   * Selects which beat phase (`0 .. beatsPerMeasure - 1`) in `beatTimes` corresponds to Beat 1 (downbeat)
   * using CREMA chord transitions on barlines vs inner beats + intra-bar chord purity + rhythmic accent.
   */
  private selectDownbeatPhaseOnBeats(
    crema: CremaNeuralOutput,
    beatTimes: number[],
    beatsPerMeasure: number,
    duration: number,
    onset: Float32Array,
    envRate: number
  ): number {
    if (beatTimes.length < beatsPerMeasure * 2 || crema.numFrames < 16) return 0;

    const fr = crema.frameRate;
    const nIdx = CREMA_LABELS.findIndex(l => l.isNoChord);
    const vecBefore = new Float32Array(12);
    const vecAfter = new Float32Array(12);

    const avgRootVec = (t0: number, t1: number, out: Float32Array): number => {
      out.fill(0);
      const f0 = Math.max(0, Math.round(t0 * fr));
      const f1 = Math.min(crema.numFrames, Math.max(f0 + 1, Math.round(t1 * fr)));
      let wSum = 0;
      for (let f = f0; f < f1; f++) {
        const noP = nIdx >= 0 ? crema.chordTag[f * 170 + nIdx] : 0;
        const w = Math.max(0.02, 1 - noP * 0.9);
        const rBase = f * 13;
        for (let r = 0; r < 12; r++) out[r] += crema.chordRoot[rBase + r] * w;
        wSum += w;
      }
      if (wSum > 0) {
        const inv = 1 / wSum;
        for (let r = 0; r < 12; r++) out[r] *= inv;
      }
      return wSum / Math.max(1, f1 - f0);
    };

    // Precompute harmonic novelty at every tracked beat index
    const beatNov = new Float32Array(beatTimes.length);
    for (let i = 1; i < beatTimes.length - 1; i++) {
      const t = beatTimes[i];
      const halfLeft = Math.min(0.6, (t - beatTimes[i - 1]) * 0.55);
      const halfRight = Math.min(0.6, (beatTimes[i + 1] - t) * 0.55);
      const a1 = avgRootVec(t - halfLeft, t, vecBefore);
      const a2 = avgRootVec(t, t + halfRight, vecAfter);
      const active = Math.min(a1, a2);
      if (active < 0.15) continue;
      let l1 = 0;
      for (let r = 0; r < 12; r++) l1 += Math.abs(vecAfter[r] - vecBefore[r]);
      beatNov[i] = l1 * 0.5 * active;
    }

    const tagAvg = new Float32Array(170);
    let bestPhase = 0;
    let bestScore = -Infinity;

    for (let phase = 0; phase < beatsPerMeasure; phase++) {
      let barBoundaryNov = 0;
      let innerBeatNov = 0;
      let puritySum = 0;
      let beat1OnsetSum = 0;
      let otherOnsetSum = 0;
      let bars = 0;

      for (let b = phase; b + beatsPerMeasure < beatTimes.length; b += beatsPerMeasure) {
        const barStart = beatTimes[b];
        const barEnd = beatTimes[b + beatsPerMeasure];
        if (barEnd > duration) break;

        if (b > 0) barBoundaryNov += beatNov[b];

        let locInner = 0;
        let innerW = 0;
        for (let off = 1; off < beatsPerMeasure; off++) {
          const w = beatsPerMeasure === 4 && off === 2 ? 0.35 : 1.0;
          locInner += beatNov[b + off] * w;
          innerW += w;
        }
        innerBeatNov += innerW > 0 ? locInner / innerW : 0;

        // Intra-measure chord purity
        const span = barEnd - barStart;
        const f0 = Math.max(0, Math.round((barStart + span * 0.08) * fr));
        const f1 = Math.min(crema.numFrames, Math.max(f0 + 1, Math.round((barEnd - span * 0.08) * fr)));
        tagAvg.fill(0);
        for (let f = f0; f < f1; f++) {
          const base = f * 170;
          for (let c = 0; c < 170; c++) tagAvg[c] += crema.chordTag[base + c];
        }
        const nf = f1 - f0;
        if (nf > 0) {
          let peak = 0;
          for (let c = 0; c < 170; c++) {
            if (c === nIdx) continue;
            const p = tagAvg[c] / nf;
            if (p > peak) peak = p;
          }
          puritySum += peak;
        }

        if (onset.length > 0) {
          const o1 = Math.round(barStart * envRate);
          if (o1 >= 1 && o1 < onset.length - 1) {
            beat1OnsetSum += onset[o1] + 0.5 * (onset[o1 - 1] + onset[o1 + 1]);
          }
          let otherO = 0;
          for (let off = 1; off < beatsPerMeasure; off++) {
            const ob = Math.round(beatTimes[b + off] * envRate);
            if (ob >= 1 && ob < onset.length - 1) {
              otherO += onset[ob] + 0.5 * (onset[ob - 1] + onset[ob + 1]);
            }
          }
          otherOnsetSum += otherO / Math.max(1, beatsPerMeasure - 1);
        }

        bars++;
      }

      if (bars === 0) continue;
      const avgBarNov = barBoundaryNov / bars;
      const avgInnerNov = innerBeatNov / bars;
      const avgPurity = puritySum / bars;
      const onsetRatio = otherOnsetSum > 1e-6 ? (beat1OnsetSum / bars) / (otherOnsetSum / bars) - 1 : 0;

      const score = (avgBarNov - avgInnerNov) * 1.7 + avgPurity * 1.3 + Math.max(-0.5, Math.min(0.5, onsetRatio)) * 0.2;
      if (score > bestScore) {
        bestScore = score;
        bestPhase = phase;
      }
    }

    return bestPhase;
  }

  /**
   * Aligns `offsetSec` to the true downbeat (beat 1 of each measure) using CREMA's
   * frame-level chord changes + intra-measure harmonic purity + rhythmic onset accent.
   * Solves the classic 1-beat/2-beat/3-beat phase shift on pickup notes and off-beat starts.
   */
  private refineDownbeatOffsetWithCrema(
    crema: CremaNeuralOutput,
    initialOffsetSec: number,
    beatSec: number,
    beatsPerMeasure: number,
    duration: number,
    onset: Float32Array,
    envRate: number
  ): number {
    const measureDur = beatSec * beatsPerMeasure;
    if (crema.numFrames < 16 || duration < measureDur * 2) {
      return initialOffsetSec;
    }

    const fr = crema.frameRate;
    const nIdx = CREMA_LABELS.findIndex(l => l.isNoChord);
    const maxEvalSec = Math.min(duration - beatSec, initialOffsetSec + 90);

    // Helper: average CREMA 13-dim root distribution over symmetric half-open [t0, t1)
    const avgRootVec = (t0: number, t1: number, out: Float32Array): number => {
      out.fill(0);
      const f0 = Math.max(0, Math.round(t0 * fr));
      const f1 = Math.min(crema.numFrames, Math.max(f0 + 1, Math.round(t1 * fr)));
      let wSum = 0;
      for (let f = f0; f < f1; f++) {
        const noP = nIdx >= 0 ? crema.chordTag[f * 170 + nIdx] : 0;
        const w = Math.max(0.02, 1 - noP * 0.9);
        const rBase = f * 13;
        for (let r = 0; r < 12; r++) {
          out[r] += crema.chordRoot[rBase + r] * w;
        }
        wSum += w;
      }
      if (wSum > 0) {
        const inv = 1 / wSum;
        for (let r = 0; r < 12; r++) out[r] *= inv;
      }
      return wSum / Math.max(1, f1 - f0);
    };

    const vecBefore = new Float32Array(12);
    const vecAfter = new Float32Array(12);

    const harmonicNoveltyAt = (t: number): number => {
      const half = beatSec * 0.48;
      if (t - half < 0 || t + half > duration) return 0;
      const a1 = avgRootVec(t - half, t, vecBefore);
      const a2 = avgRootVec(t, t + half, vecAfter);
      const active = Math.min(a1, a2);
      if (active < 0.15) return 0;
      let l1 = 0;
      for (let r = 0; r < 12; r++) l1 += Math.abs(vecAfter[r] - vecBefore[r]);
      return l1 * 0.5 * active; // in [0, 1]
    };

    // 1. Fine sub-beat phase alignment (±0.25 beat) onto exact harmonic + rhythmic beat attacks
    let fineOffset = initialOffsetSec;
    let bestFineScore = -Infinity;
    const fineSteps = 12;
    for (let i = 0; i <= fineSteps; i++) {
      const delta = ((i / fineSteps) - 0.5) * 0.5 * beatSec;
      const cand = initialOffsetSec + delta;
      if (cand < 0) continue;

      let novSum = 0;
      let onsetSum = 0;
      let count = 0;
      for (let t = cand + beatSec; t < maxEvalSec; t += beatSec) {
        novSum += harmonicNoveltyAt(t);
        if (onset.length > 0) {
          const oIdx = Math.round(t * envRate);
          if (oIdx >= 1 && oIdx < onset.length - 1) {
            onsetSum += onset[oIdx] + 0.5 * (onset[oIdx - 1] + onset[oIdx + 1]);
          }
        }
        count++;
      }
      if (count === 0) continue;
      // Blend harmonic transition sharpness with rhythmic onset alignment
      const score = (novSum / count) * 1.5 + (onsetSum / count) * 0.45;
      if (score > bestFineScore) {
        bestFineScore = score;
        fineOffset = cand;
      }
    }

    // 2. Test all `beatsPerMeasure` downbeat shifts (beat 1 vs 2 vs 3 vs 4)
    const tagAvg = new Float32Array(170);
    let bestDownbeatOffset = fineOffset;
    let bestDownbeatScore = -Infinity;

    // Normalize candidate shifts to stay near the start of active music (avoid skipping a full bar)
    const baseMod = fineOffset >= measureDur ? fineOffset - Math.floor(fineOffset / measureDur) * measureDur : fineOffset;
    const candidateShifts: number[] = [];
    for (let s = 0; s < beatsPerMeasure; s++) {
      let cand = fineOffset + s * beatSec;
      // If shifting forward puts us past a full measure from 0, also check wrapping back by 1 measure
      if (cand - measureDur >= 0 && cand - measureDur >= baseMod - beatSec * 0.5) {
        cand -= measureDur;
      }
      candidateShifts.push(Math.max(0, cand));
    }

    for (const candOffset of candidateShifts) {
      let barBoundaryNov = 0;
      let innerBeatNov = 0;
      let barPuritySum = 0;
      let beat1OnsetSum = 0;
      let otherBeatOnsetSum = 0;
      let barCount = 0;

      for (let barStart = candOffset; barStart + measureDur <= maxEvalSec + beatSec; barStart += measureDur) {
        // Harmonic change ON beat 1 (barline) vs ON beats 2 & 4 (non-downbeat inner beats)
        if (barStart >= beatSec) {
          barBoundaryNov += harmonicNoveltyAt(barStart);
        }
        let localInner = 0;
        let innerCount = 0;
        for (let b = 1; b < beatsPerMeasure; b++) {
          // Beat 3 (half-bar) naturally hosts 2-chord bars, so weight beats 2 & 4 strongest as anti-barlines
          const w = beatsPerMeasure === 4 && b === 2 ? 0.35 : 1.0;
          localInner += harmonicNoveltyAt(barStart + b * beatSec) * w;
          innerCount += w;
        }
        innerBeatNov += innerCount > 0 ? localInner / innerCount : 0;

        // Intra-measure harmonic purity: true bars contain one coherent chord (high peak probability)
        const f0 = Math.max(0, Math.floor((barStart + beatSec * 0.15) * fr));
        const f1 = Math.min(crema.numFrames - 1, Math.ceil((barStart + measureDur - beatSec * 0.15) * fr));
        tagAvg.fill(0);
        let frames = 0;
        for (let f = f0; f <= f1; f++) {
          const base = f * 170;
          for (let c = 0; c < 170; c++) tagAvg[c] += crema.chordTag[base + c];
          frames++;
        }
        if (frames > 0) {
          let peak = 0;
          for (let c = 0; c < 170; c++) {
            if (c === nIdx) continue;
            const p = tagAvg[c] / frames;
            if (p > peak) peak = p;
          }
          barPuritySum += peak;
        }

        // Rhythmic onset accent on beat 1 vs other beats
        if (onset.length > 0) {
          const o1 = Math.round(barStart * envRate);
          if (o1 >= 1 && o1 < onset.length - 1) {
            beat1OnsetSum += onset[o1] + 0.5 * (onset[o1 - 1] + onset[o1 + 1]);
          }
          let otherO = 0;
          for (let b = 1; b < beatsPerMeasure; b++) {
            const ob = Math.round((barStart + b * beatSec) * envRate);
            if (ob >= 1 && ob < onset.length - 1) {
              otherO += onset[ob] + 0.5 * (onset[ob - 1] + onset[ob + 1]);
            }
          }
          otherBeatOnsetSum += otherO / Math.max(1, beatsPerMeasure - 1);
        }

        barCount++;
      }

      if (barCount === 0) continue;

      const avgBarNov = barBoundaryNov / barCount;
      const avgInnerNov = innerBeatNov / barCount;
      const avgPurity = barPuritySum / barCount;
      const onsetRatio =
        otherBeatOnsetSum > 1e-6 ? (beat1OnsetSum / barCount) / (otherBeatOnsetSum / barCount) - 1 : 0;

      const totalScore = (avgBarNov - avgInnerNov) * 1.6 + avgPurity * 1.25 + Math.max(-0.5, Math.min(0.5, onsetRatio)) * 0.2;
      if (totalScore > bestDownbeatScore) {
        bestDownbeatScore = totalScore;
        bestDownbeatOffset = candOffset;
      }
    }

    return Math.max(0, Math.round(bestDownbeatOffset * 100) / 100);
  }

  private estimateKeyFromNeural(crema: CremaNeuralOutput): { rootPc: number; keyRoot: string; scaleId: string } {
    const pitchSum = new Float32Array(12);
    const rootSum = new Float32Array(12);
    const nIdx = CREMA_LABELS.findIndex(l => l.isNoChord);

    let firstRootPc = -1;
    let lastRootPc = -1;

    for (let f = 0; f < crema.numFrames; f++) {
      const noChordP = nIdx >= 0 ? crema.chordTag[f * 170 + nIdx] : 0;
      const w = Math.max(0, 1 - noChordP);
      if (w < 0.25) continue;

      const pBase = f * 12;
      const rBase = f * 13;
      let frameBestRoot = 0;
      let frameBestProb = -1;
      for (let pc = 0; pc < 12; pc++) {
        pitchSum[pc] += crema.chordPitch[pBase + pc] * w;
        const rp = crema.chordRoot[rBase + pc];
        rootSum[pc] += rp * w;
        if (rp > frameBestProb) {
          frameBestProb = rp;
          frameBestRoot = pc;
        }
      }
      if (frameBestProb > 0.35) {
        if (firstRootPc < 0) firstRootPc = frameBestRoot;
        lastRootPc = frameBestRoot;
      }
    }

    // Normalize both distributions
    let pMax = 1e-6;
    let rMax = 1e-6;
    for (let pc = 0; pc < 12; pc++) {
      if (pitchSum[pc] > pMax) pMax = pitchSum[pc];
      if (rootSum[pc] > rMax) rMax = rootSum[pc];
    }
    const blended = new Float32Array(12);
    for (let pc = 0; pc < 12; pc++) {
      blended[pc] = 0.65 * (pitchSum[pc] / pMax) + 0.35 * (rootSum[pc] / rMax);
    }

    const baseKey = this.estimateKey(blended);

    // Disambiguate relative major/minor using CREMA's neural root histogram (tonic root prevalence)
    const majPc = baseKey.scaleId === 'major' ? baseKey.rootPc : (baseKey.rootPc + 3) % 12;
    const minPc = (majPc + 9) % 12;
    const majRootWeight = rootSum[majPc] / rMax + (firstRootPc === majPc ? 0.12 : 0) + (lastRootPc === majPc ? 0.18 : 0);
    const minRootWeight = rootSum[minPc] / rMax + (firstRootPc === minPc ? 0.12 : 0) + (lastRootPc === minPc ? 0.18 : 0);

    if (baseKey.scaleId === 'major' && minRootWeight > majRootWeight * 1.35) {
      return { rootPc: minPc, keyRoot: MINOR_ROOT_SPELLING[minPc], scaleId: 'natural_minor' };
    }
    if (baseKey.scaleId === 'natural_minor' && majRootWeight > minRootWeight * 1.35) {
      return { rootPc: majPc, keyRoot: MAJOR_ROOT_SPELLING[majPc], scaleId: 'major' };
    }

    return baseKey;
  }

  private buildNeuralChordPriors(
    validClassIndices: number[],
    keyRootPc: number,
    scaleId: string
  ): Float32Array {
    const priors = new Float32Array(validClassIndices.length);
    const isMinor = scaleId === 'natural_minor' || scaleId === 'harmonic_minor' || scaleId === 'dorian';

    // Expected diatonic chord qualities + common secondary dominants / borrowed chords
    const diatonicMap = new Map<number, Set<CremaQuality>>();
    const secondaryMap = new Map<number, Set<CremaQuality>>();
    const addTo = (map: Map<number, Set<CremaQuality>>, semi: number, quals: CremaQuality[]) => {
      const pc = (keyRootPc + semi) % 12;
      const set = map.get(pc) ?? new Set<CremaQuality>();
      for (const q of quals) set.add(q);
      map.set(pc, set);
    };

    if (isMinor) {
      addTo(diatonicMap, 0, ['min', 'min7', 'sus2', 'sus4']);
      addTo(diatonicMap, 2, ['dim', 'hdim7', 'min', 'min7']);
      addTo(diatonicMap, 3, ['maj', 'maj7']);
      addTo(diatonicMap, 5, ['min', 'min7', 'maj', '7']);
      addTo(diatonicMap, 7, ['min', 'min7', 'maj', '7', 'sus4']);
      addTo(diatonicMap, 8, ['maj', 'maj7']);
      addTo(diatonicMap, 10, ['maj', '7']);
      addTo(secondaryMap, 2, ['maj', '7']);
    } else {
      addTo(diatonicMap, 0, ['maj', 'maj7', 'sus2', 'sus4']);
      addTo(diatonicMap, 2, ['min', 'min7', 'sus4']);
      addTo(diatonicMap, 4, ['min', 'min7']);
      addTo(diatonicMap, 5, ['maj', 'maj7']);
      addTo(diatonicMap, 7, ['maj', '7', 'sus4']);
      addTo(diatonicMap, 9, ['min', 'min7']);
      addTo(diatonicMap, 11, ['dim', 'hdim7']);
      // Secondary dominants (V/V = II, V/vi = III, V/ii = VI) & modal interchange (bVII, iv)
      addTo(secondaryMap, 2, ['maj', '7']);
      addTo(secondaryMap, 4, ['maj', '7']);
      addTo(secondaryMap, 5, ['min', 'min7']);
      addTo(secondaryMap, 9, ['maj', '7']);
      addTo(secondaryMap, 10, ['maj']);
    }

    for (let k = 0; k < validClassIndices.length; k++) {
      const info = CREMA_LABELS[validClassIndices[k]];
      const q = info.quality;
      if (!q) continue;

      let bonus = 0;
      if (diatonicMap.get(info.rootPc)?.has(q)) {
        bonus += 0.06;
      } else if (secondaryMap.get(info.rootPc)?.has(q)) {
        bonus += 0.04;
      }

      // Mild regularization only on rare extensions so CREMA's major/minor/7th decisions stay faithful
      if (q === 'maj6' || q === 'min6' || q === 'minmaj7') {
        bonus -= 0.14;
      } else if (q === 'aug' || q === 'dim7' || q === 'sus2') {
        bonus -= 0.08;
      }

      priors[k] = bonus;
    }

    return priors;
  }

  private formatCremaChord(classIdx: number, preferFlats: boolean): string {
    const info = CREMA_LABELS[classIdx];
    if (!info || info.rootPc < 0 || !info.quality) return 'C';

    const rootName = (preferFlats ? FLAT_ROOTS : SHARP_ROOTS)[info.rootPc];
    switch (info.quality) {
      case 'maj':
        return rootName;
      case 'maj6':
        return `${rootName}6`;
      case 'min':
        return `${rootName}m`;
      case 'min6':
        return `${rootName}m6`;
      case '7':
        return `${rootName}7`;
      case 'maj7':
        return `${rootName}maj7`;
      case 'min7':
        return `${rootName}m7`;
      case 'hdim7':
        return `${rootName}m7b5`;
      case 'dim':
        return `${rootName}dim`;
      case 'dim7':
        return `${rootName}dim7`;
      case 'aug':
        return `${rootName}aug`;
      case 'sus2':
        return `${rootName}sus2`;
      case 'sus4':
        return `${rootName}sus4`;
      case 'minmaj7':
        return `${rootName}mMaj7`;
    }
  }

  private mapLinkSegSectionsToMeasures(
    segments: NeuralStructureSegment[],
    barBounds: { startSec: number; midSec: number; endSec: number }[],
    isFr: boolean
  ): Map<number, string> {
    const labels = new Map<number, string>();
    const measureCount = barBounds.length;
    if (segments.length === 0 || measureCount === 0) return labels;

    const labelName = (raw: LinkSegLabel): string | null => {
      switch (raw) {
        case 'intro':
          return 'Intro';
        case 'verse':
          return isFr ? 'Couplet' : 'Verse';
        case 'chorus':
          return isFr ? 'Refrain' : 'Chorus';
        case 'bridge':
          return isFr ? 'Pont' : 'Bridge';
        case 'inst':
          return 'Instrumental';
        case 'outro':
          return 'Outro';
        case 'silence':
          return null;
      }
    };

    const nearestBarIndex = (sec: number): number => {
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < measureCount; i++) {
        const d = Math.abs(barBounds[i].startSec - sec);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    };

    interface MappedSec {
      startMeasure: number;
      baseName: string;
    }

    const mapped: MappedSec[] = [];
    for (const seg of segments) {
      const name = labelName(seg.label);
      if (!name) continue;

      let mStart = nearestBarIndex(seg.startSec);

      // Gentle 2-bar alignment snap for clean phrase starts on longer songs
      if (mapped.length > 0 && measureCount >= 12 && mStart % 2 === 1) {
        const prevEven = mStart - 1;
        const nextEven = mStart + 1;
        const distPrev = prevEven >= 0 ? Math.abs(seg.startSec - barBounds[prevEven].startSec) : Infinity;
        const distNext = nextEven < measureCount ? Math.abs(seg.startSec - barBounds[nextEven].startSec) : Infinity;
        const snapped = distPrev <= distNext ? prevEven : nextEven;
        const barDur = Math.max(0.5, barBounds[mStart].endSec - barBounds[mStart].startSec);
        if (snapped >= 0 && snapped < measureCount && Math.abs(seg.startSec - barBounds[snapped].startSec) <= barDur * 0.65) {
          mStart = snapped;
        }
      }

      if (mapped.length === 0) {
        mapped.push({ startMeasure: 0, baseName: name });
        continue;
      }

      const prev = mapped[mapped.length - 1];
      if (mStart <= prev.startMeasure + 1) {
        // Collapse micro-segments (< 2 bars)
        if (prev.baseName === 'Intro' && name !== 'Intro') {
          prev.baseName = name;
        }
        continue;
      }

      // Avoid back-to-back duplicate Intro/Outro labels
      if (prev.baseName === name && (name === 'Intro' || name === 'Outro')) {
        continue;
      }

      mapped.push({ startMeasure: mStart, baseName: name });
    }

    if (mapped.length === 0) return labels;

    const totals = new Map<string, number>();
    for (const s of mapped) {
      totals.set(s.baseName, (totals.get(s.baseName) ?? 0) + 1);
    }

    const counts = new Map<string, number>();
    for (const s of mapped) {
      const total = totals.get(s.baseName) ?? 1;
      const idx = (counts.get(s.baseName) ?? 0) + 1;
      counts.set(s.baseName, idx);
      labels.set(s.startMeasure, total > 1 ? `${s.baseName} ${idx}` : s.baseName);
    }

    return labels;
  }

  private detectTempoAndOffset(
    samples: Float32Array,
    sampleRate: number,
    fixedBpm?: number
  ): { exactBpm: number; offsetSec: number; onset: Float32Array; envRate: number } {
    const frameSize = 512;
    const hopSize = 128;
    const numFrames = Math.max(0, Math.floor((samples.length - frameSize) / hopSize));
    const envRate = sampleRate / hopSize;
    if (numFrames < 16) {
      return { exactBpm: fixedBpm ?? 110, offsetSec: 0, onset: new Float32Array(0), envRate };
    }

    // Enveloppe 2 bandes (grave/kick via filtre passe-bas 1-pôle + haut-médium/attaques)
    const energy = new Float32Array(numFrames);
    const lowEnergy = new Float32Array(numFrames);
    const highEnergy = new Float32Array(numFrames);
    const alpha = Math.min(0.95, (2 * Math.PI * 180) / (sampleRate + 2 * Math.PI * 180));
    let lpState = 0;

    for (let f = 0; f < numFrames; f++) {
      const start = f * hopSize;
      let sumSq = 0;
      let lowSq = 0;
      let highSq = 0;
      for (let i = 0; i < frameSize; i++) {
        const v = samples[start + i];
        lpState += alpha * (v - lpState);
        const hp = v - lpState;
        sumSq += v * v;
        lowSq += lpState * lpState;
        highSq += hp * hp;
      }
      energy[f] = Math.sqrt(sumSq / frameSize);
      lowEnergy[f] = Math.log1p(Math.sqrt(lowSq / frameSize) * 18);
      highEnergy[f] = Math.log1p(Math.sqrt(highSq / frameSize) * 18);
    }

    // Ignore le silence initial
    const sortedE = Array.from(energy).filter(v => v > 0.001).sort((a, b) => a - b);
    const medianE = sortedE.length > 0 ? sortedE[Math.floor(sortedE.length * 0.5)] : 0.05;
    const silenceThresh = medianE * 0.14;
    let firstActiveFrame = 0;
    for (let f = 0; f < numFrames; f++) {
      if (energy[f] > silenceThresh) {
        firstActiveFrame = f;
        break;
      }
    }

    // Flux d'attaques pondéré (grave + attaques d'accords/caisse claire)
    const rawFlux = new Float32Array(numFrames);
    for (let f = 1; f < numFrames; f++) {
      const dLow = Math.max(0, lowEnergy[f] - lowEnergy[f - 1]);
      const dHigh = Math.max(0, highEnergy[f] - highEnergy[f - 1]);
      rawFlux[f] = dLow * 1.3 + dHigh * 0.9;
    }

    const onset = new Float32Array(numFrames);
    const winHalf = 8;
    for (let f = 0; f < numFrames; f++) {
      let localSum = 0;
      let count = 0;
      const from = Math.max(0, f - winHalf);
      const to = Math.min(numFrames - 1, f + winHalf);
      for (let j = from; j <= to; j++) {
        localSum += rawFlux[j];
        count++;
      }
      const val = rawFlux[f] - (localSum / count) * 0.82;
      onset[f] = val > 0 ? val : 0;
    }

    const analysisStart = firstActiveFrame;
    const analysisEnd = Math.min(numFrames, analysisStart + Math.floor(120 * envRate));
    const analysisLen = analysisEnd - analysisStart;

    let exactBpm = fixedBpm ?? 115;

    if (!fixedBpm && analysisLen > Math.floor(4 * envRate)) {
      const minBpm = 65;
      const maxBpm = 185;
      const minLag = Math.max(1, Math.floor((60 * envRate) / maxBpm));
      const maxLag = Math.min(Math.floor(analysisLen / 2), Math.ceil((60 * envRate) / minBpm));

      const maxCorrLag = Math.min(maxLag * 2, Math.floor(analysisLen / 2));
      const rawCorr = new Float32Array(maxCorrLag + 2);
      for (let lag = minLag; lag <= maxCorrLag; lag++) {
        let sum = 0;
        const limit = analysisEnd - lag;
        for (let i = analysisStart; i < limit; i++) {
          sum += onset[i] * onset[i + lag];
        }
        rawCorr[lag] = sum / Math.max(1, limit - analysisStart);
      }

      let bestLag = Math.round((60 * envRate) / 115);
      let bestScore = -1;

      for (let lag = minLag; lag <= maxLag; lag++) {
        const candidateBpm = (60 * envRate) / lag;
        const prior = Math.exp(-0.5 * Math.pow(Math.log2(candidateBpm / 116) / 0.55, 2));
        const harmonic2 = lag * 2 <= maxCorrLag ? rawCorr[lag * 2] * 0.4 : 0;
        const score = (rawCorr[lag] + harmonic2) * prior;
        if (score > bestScore) {
          bestScore = score;
          bestLag = lag;
        }
      }

      // Raffinement haute précision sur le pic à 4 temps (1 mesure) : précision 4× supérieure (~0.1 BPM)
      let refinedBeatLag = bestLag;
      const barLagCenter = Math.round(bestLag * 4);
      const searchRad = 4;
      if (barLagCenter + searchRad + 1 < Math.floor(analysisLen / 2)) {
        const barCorr = new Float32Array(searchRad * 2 + 3);
        let bestBarOffset = searchRad + 1;
        let bestBarVal = -1;
        for (let k = 0; k < barCorr.length; k++) {
          const lag = barLagCenter - (searchRad + 1) + k;
          let sum = 0;
          const limit = analysisEnd - lag;
          for (let i = analysisStart; i < limit; i++) {
            sum += onset[i] * onset[i + lag];
          }
          const val = sum / Math.max(1, limit - analysisStart);
          barCorr[k] = val;
          if (k >= 1 && k <= barCorr.length - 2 && val > bestBarVal) {
            bestBarVal = val;
            bestBarOffset = k;
          }
        }
        let refinedBarLag = barLagCenter - (searchRad + 1) + bestBarOffset;
        const y0 = barCorr[bestBarOffset - 1];
        const y1 = barCorr[bestBarOffset];
        const y2 = barCorr[bestBarOffset + 1];
        const denom = y0 - 2 * y1 + y2;
        if (Math.abs(denom) > 1e-9) {
          const delta = 0.5 * (y0 - y2) / denom;
          if (Math.abs(delta) < 1) {
            refinedBarLag += delta;
          }
        }
        refinedBeatLag = refinedBarLag / 4;
      } else if (bestLag > minLag && bestLag < maxLag) {
        const y0 = rawCorr[bestLag - 1];
        const y1 = rawCorr[bestLag];
        const y2 = rawCorr[bestLag + 1];
        const denom = y0 - 2 * y1 + y2;
        if (Math.abs(denom) > 1e-9) {
          const delta = 0.5 * (y0 - y2) / denom;
          if (Math.abs(delta) < 1) {
            refinedBeatLag = bestLag + delta;
          }
        }
      }

      exactBpm = Math.max(60, Math.min(190, (60 * envRate) / refinedBeatLag));
    }

    // Alignement de phase du premier temps sur une longue fenêtre (60s)
    const beatPeriodFrames = (60 * envRate) / exactBpm;
    const phaseSteps = 48;
    const phaseWindowEnd = Math.min(numFrames, analysisStart + Math.floor(60 * envRate));
    let bestPhase = 0;
    let bestPhaseScore = -1;

    for (let p = 0; p < phaseSteps; p++) {
      const phase = (p / phaseSteps) * beatPeriodFrames;
      let score = 0;
      let beatsChecked = 0;
      for (let pos = analysisStart + phase; pos < phaseWindowEnd - 1; pos += beatPeriodFrames) {
        const idx = Math.round(pos);
        const val = onset[idx] + 0.5 * ((onset[idx - 1] ?? 0) + (onset[idx + 1] ?? 0));
        score += val;
        beatsChecked++;
      }
      if (beatsChecked > 0 && score / beatsChecked > bestPhaseScore) {
        bestPhaseScore = score / beatsChecked;
        bestPhase = phase;
      }
    }

    const rawOffsetSec = (analysisStart + bestPhase) / envRate;
    const offsetSec = Math.max(0, Math.round(rawOffsetSec * 100) / 100);
    return { exactBpm, offsetSec, onset, envRate };
  }

  private async detectKeyAndChords(
    samples: Float32Array,
    sampleRate: number,
    duration: number,
    exactBpm: number,
    offsetSec: number,
    beatsPerMeasure: number,
    onset: Float32Array,
    envRate: number,
    report: (status: string) => void,
    isFr: boolean,
    fixedKeyRoot?: string,
    fixedScaleId?: string
  ): Promise<{ keyRoot: string; scaleId: string; measures: SongMeasure[] }> {
    const beatSec = 60 / exactBpm;
    const measureDuration = beatSec * beatsPerMeasure;
    const usableDuration = Math.max(measureDuration, duration - offsetSec);
    const totalMeasures = Math.max(1, Math.min(240, Math.ceil(usableDuration / measureDuration)));

    // Pré-calcule le mapping bin FFT -> classe de hauteur (0..11) pour 2 bandes distinctes :
    // 1. BASSE (40 Hz – 235 Hz : Mi1 à Si♭3) -> capture fidèlement la fondamentale jouée par la basse
    // 2. HARMONIE (130 Hz – 2200 Hz : Do3 à Do♯7) -> capture guitares, piano, nappes
    const halfFft = this.fftSize / 2;
    const binPitchClass = new Int8Array(halfFft).fill(-1);
    const binBassWeight = new Float32Array(halfFft);
    const binHarmWeight = new Float32Array(halfFft);
    const binToFreq = sampleRate / this.fftSize;

    for (let k = 1; k < halfFft; k++) {
      const freq = k * binToFreq;
      if (freq < 40 || freq > 2200) continue;
      const midiFloat = 69 + 12 * Math.log2(freq / 440);
      const nearestMidi = Math.round(midiFloat);
      const dist = Math.abs(midiFloat - nearestMidi);
      const tuningWeight = Math.max(0, Math.cos(dist * Math.PI));
      const pc = ((nearestMidi % 12) + 12) % 12;
      binPitchClass[k] = pc;

      if (freq >= 40 && freq <= 235) {
        // Pic de sensibilité entre 55 Hz et 165 Hz (tessiture principale de la basse)
        const bassBand = freq < 165 ? 1.0 : Math.max(0.2, 1 - (freq - 165) / 85);
        binBassWeight[k] = tuningWeight * bassBand;
      }
      if (freq >= 130 && freq <= 2200) {
        const harmBand = freq < 950 ? 1.0 : Math.max(0.35, 1 - (freq - 950) / 1600);
        binHarmWeight[k] = tuningWeight * harmBand;
      }
    }

    const measureHarmChromas: Float32Array[] = [];
    const measureBassChromas: Float32Array[] = [];
    const measureEnergies: number[] = [];
    const globalChroma = new Float32Array(12);
    const re = new Float32Array(this.fftSize);
    const im = new Float32Array(this.fftSize);

    // 6 tranches par mesure avec filtrage MÉDIAN par note :
    // rejette les coups de batterie / caisse claire transitoires et conserve la basse + les accords tenus
    const slicesPerMeasure = 6;
    const sliceHarmBuf: Float32Array[] = Array.from({ length: slicesPerMeasure }, () => new Float32Array(12));
    const sliceBassBuf: Float32Array[] = Array.from({ length: slicesPerMeasure }, () => new Float32Array(12));

    // Suivi léger de phase locale pour compenser toute micro-dérive de tempo sur 3–5 minutes
    let trackedMeasureStart = offsetSec;

    for (let m = 0; m < totalMeasures; m++) {
      if (m > 0) {
        const predicted = trackedMeasureStart + measureDuration;
        if (onset.length > 0) {
          // Recalage doux dans +/- 10% d'un temps autour de la position prédite
          const searchRadiusFrames = Math.max(1, Math.round(beatSec * 0.1 * envRate));
          const centerFrame = Math.round(predicted * envRate);
          let bestFrame = centerFrame;
          let bestVal = (onset[centerFrame] ?? 0) * 1.15; // léger biais vers la grille régulière
          for (let df = -searchRadiusFrames; df <= searchRadiusFrames; df++) {
            const idx = centerFrame + df;
            if (idx >= 0 && idx < onset.length && onset[idx] > bestVal) {
              bestVal = onset[idx];
              bestFrame = idx;
            }
          }
          // Lissage (30% suivi local, 70% tempo constant) pour éviter les sauts brusques
          const snappedSec = bestFrame / envRate;
          trackedMeasureStart = predicted * 0.7 + snappedSec * 0.3;
        } else {
          trackedMeasureStart = predicted;
        }
      }

      const mStartSec = trackedMeasureStart;
      let energySum = 0;
      let validSlices = 0;

      for (let s = 0; s < slicesPerMeasure; s++) {
        // Échantillonne le cœur de la mesure (de 10% à 90% pour éviter les transitions de bord)
        const relPos = 0.1 + (s / (slicesPerMeasure - 1)) * 0.8;
        const sliceSec = mStartSec + relPos * measureDuration;
        const centerSample = Math.floor(sliceSec * sampleRate);
        const startSample = Math.max(0, Math.min(samples.length - this.fftSize, centerSample - this.fftSize / 2));
        if (startSample < 0 || startSample + this.fftSize > samples.length) continue;

        let sliceSq = 0;
        for (let i = 0; i < this.fftSize; i++) {
          const sample = samples[startSample + i];
          sliceSq += sample * sample;
          re[i] = sample * this.hannWindow[i];
          im[i] = 0;
        }

        const rms = Math.sqrt(sliceSq / this.fftSize);
        energySum += rms;

        this.fftInPlace(re, im);

        const sHarm = sliceHarmBuf[validSlices];
        const sBass = sliceBassBuf[validSlices];
        sHarm.fill(0);
        sBass.fill(0);

        for (let k = 1; k < halfFft; k++) {
          const pc = binPitchClass[k];
          if (pc < 0) continue;
          const mag = Math.hypot(re[k], im[k]);
          if (binHarmWeight[k] > 0) {
            // Compression logarithmique : réduit l'écrasement par les harmoniques fortes / voix
            sHarm[pc] += Math.log1p(mag * 3.5) * binHarmWeight[k];
          }
          if (binBassWeight[k] > 0) {
            // Puissance sur la basse : isole nettement la note de basse dominante
            sBass[pc] += Math.pow(mag, 1.35) * binBassWeight[k];
          }
        }

        validSlices++;
      }

      const avgEnergy = validSlices > 0 ? energySum / validSlices : 0;
      measureEnergies.push(avgEnergy);

      const harmChroma = new Float32Array(12);
      const bassChroma = new Float32Array(12);

      if (validSlices > 0) {
        const tmpH = new Float32Array(validSlices);
        const tmpB = new Float32Array(validSlices);
        const midIdx = Math.floor(validSlices / 2);

        for (let pc = 0; pc < 12; pc++) {
          for (let s = 0; s < validSlices; s++) {
            tmpH[s] = sliceHarmBuf[s][pc];
            tmpB[s] = sliceBassBuf[s][pc];
          }
          tmpH.sort();
          tmpB.sort();
          // Médiane (ou moyenne des 2 valeurs centrales) -> immunisé contre les coups de batterie
          harmChroma[pc] = validSlices % 2 === 1
            ? tmpH[midIdx]
            : 0.5 * (tmpH[midIdx - 1] + tmpH[midIdx]);
          bassChroma[pc] = validSlices % 2 === 1
            ? tmpB[midIdx]
            : 0.5 * (tmpB[midIdx - 1] + tmpB[midIdx]);
        }

        // Soustraction du bruit de fond spectral (médiane des 12 classes) pour restaurer le contraste dans les passages chargés
        this.subtractFloorAndNormalize(harmChroma, 0.72);
        this.subtractFloorAndNormalize(bassChroma, 0.65);

        for (let pc = 0; pc < 12; pc++) {
          globalChroma[pc] += (harmChroma[pc] * 0.7 + bassChroma[pc] * 0.3) * avgEnergy;
        }
      }

      measureHarmChromas.push(harmChroma);
      measureBassChromas.push(bassChroma);

      if (m % 20 === 19) {
        await this.yieldToUi();
      }
    }

    // Supprime les mesures purement silencieuses en fin de piste
    const maxEnergy = Math.max(...measureEnergies, 1e-5);
    let activeMeasureCount = measureHarmChromas.length;
    while (activeMeasureCount > 1 && measureEnergies[activeMeasureCount - 1] < maxEnergy * 0.06) {
      activeMeasureCount--;
    }

    // 1. Estimation de la tonalité globale (ou tonalité imposée par l'utilisateur)
    const detectedKey = fixedKeyRoot
      ? this.resolveFixedKey(fixedKeyRoot, fixedScaleId || 'major')
      : this.estimateKey(globalChroma);

    const preferFlats = fixedKeyRoot
      ? fixedKeyRoot.includes('b') || fixedKeyRoot.includes('♭') || (detectedKey.scaleId === 'major' ? FLAT_MAJOR_KEYS.has(detectedKey.rootPc) : FLAT_MINOR_KEYS.has(detectedKey.rootPc))
      : (detectedKey.scaleId === 'major' ? FLAT_MAJOR_KEYS.has(detectedKey.rootPc) : FLAT_MINOR_KEYS.has(detectedKey.rootPc));

    // 2. Scoring guidé par la basse + chromagramme harmonique + pénalité hors-accord
    const templates = this.buildChordTemplates(preferFlats);
    const scaleIntervalsMap: Record<string, number[]> = {
      major: [0, 2, 4, 5, 7, 9, 11],
      natural_minor: [0, 2, 3, 5, 7, 8, 10],
      harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
      melodic_minor: [0, 2, 3, 5, 7, 9, 11],
      dorian: [0, 2, 3, 5, 7, 9, 10],
      phrygian: [0, 1, 3, 5, 7, 8, 10],
      lydian: [0, 2, 4, 6, 7, 9, 11],
      mixolydian: [0, 2, 4, 5, 7, 9, 10],
      locrian: [0, 1, 3, 5, 6, 8, 10],
      pentatonic_major: [0, 2, 4, 7, 9],
      pentatonic_minor: [0, 3, 5, 7, 10],
      blues: [0, 3, 5, 6, 7, 10]
    };
    const activeIntervals = scaleIntervalsMap[detectedKey.scaleId] ?? scaleIntervalsMap['major'];
    const scalePitchClasses = new Set<number>(
      activeIntervals.map(interval => (detectedKey.rootPc + interval) % 12)
    );

    const numStates = templates.length;
    const emissions: Float32Array[] = [];

    for (let m = 0; m < activeMeasureCount; m++) {
      const cHarm = measureHarmChromas[m];
      const cBass = measureBassChromas[m];
      const scores = new Float32Array(numStates);
      const isQuiet = measureEnergies[m] < maxEnergy * 0.08;

      let maxBassVal = 0;
      let dominantBassPc = -1;
      for (let pc = 0; pc < 12; pc++) {
        if (cBass[pc] > maxBassVal) {
          maxBassVal = cBass[pc];
          dominantBassPc = pc;
        }
      }
      const hasClearBass = maxBassVal >= 0.48;

      for (let t = 0; t < numStates; t++) {
        const tpl = templates[t];
        let harmDot = 0;
        let nonChordEnergy = 0;
        for (let pc = 0; pc < 12; pc++) {
          if (tpl.vector[pc] > 0) {
            harmDot += cHarm[pc] * tpl.vector[pc];
          } else {
            nonChordEnergy += cHarm[pc];
          }
        }

        // Contribution déterminante de la basse (résout les mélanges chargés où la voix/batterie noie le médium)
        const bassAtRoot = cBass[tpl.rootPc];
        const bassAtThird = cBass[tpl.pitchClasses[1]];
        const bassAtFifth = cBass[tpl.pitchClasses[2]];
        let bassScore = bassAtRoot * 0.42 + Math.max(bassAtThird, bassAtFifth) * 0.12;

        // Pénalité si une basse franche joue une note étrangère à cet accord
        if (hasClearBass && !tpl.pitchClasses.includes(dominantBassPc)) {
          bassScore -= 0.16;
        }

        const isDiatonic = tpl.pitchClasses.every(pc => scalePitchClasses.has(pc));
        let score = harmDot * 0.78 + bassScore - nonChordEnergy * 0.06 + (isDiatonic ? 0.045 : 0);

        // Règle stricte pour les accords 7èmes : évite que Am7 n'avale C, Am ou F dans un mix dense
        if (tpl.isSeventh) {
          const seventhPc = tpl.pitchClasses[3];
          const triadAvg = (cHarm[tpl.pitchClasses[0]] + cHarm[tpl.pitchClasses[1]] + cHarm[tpl.pitchClasses[2]]) / 3;
          const bassSupportsRoot = bassAtRoot >= 0.32;
          if (cHarm[seventhPc] < triadAvg * 0.62 || !bassSupportsRoot) {
            score -= 0.14;
          } else {
            score -= 0.045;
          }
        }

        if (isQuiet) {
          score *= 0.2;
        }
        scores[t] = score;
      }
      emissions.push(scores);
    }

    // 3. Décodage Viterbi adaptatif à la basse :
    // reste stable sur un accord tenu, mais cède immédiatement dès que la basse change de note !
    const dp: Float32Array[] = Array.from({ length: activeMeasureCount }, () => new Float32Array(numStates));
    const backptr: Int16Array[] = Array.from({ length: activeMeasureCount }, () => new Int16Array(numStates));

    for (let t = 0; t < numStates; t++) {
      dp[0][t] = emissions[0][t];
    }

    for (let m = 1; m < activeMeasureCount; m++) {
      let bassSim = 0;
      for (let pc = 0; pc < 12; pc++) {
        bassSim += measureBassChromas[m][pc] * measureBassChromas[m - 1][pc];
      }
      // Si la basse change (similarité < 0.65), aucun bonus de maintien pour suivre le changement d'accord
      const adaptiveStayBonus = bassSim < 0.65 ? 0 : 0.032;

      let bestPrevIdx = 0;
      let bestPrevVal = -Infinity;
      let secondPrevIdx = 0;
      let secondPrevVal = -Infinity;

      for (let p = 0; p < numStates; p++) {
        const val = dp[m - 1][p];
        if (val > bestPrevVal) {
          secondPrevVal = bestPrevVal;
          secondPrevIdx = bestPrevIdx;
          bestPrevVal = val;
          bestPrevIdx = p;
        } else if (val > secondPrevVal) {
          secondPrevVal = val;
          secondPrevIdx = p;
        }
      }

      for (let t = 0; t < numStates; t++) {
        const stayScore = dp[m - 1][t] + adaptiveStayBonus;
        const switchPrevIdx = t === bestPrevIdx ? secondPrevIdx : bestPrevIdx;
        const switchScore = dp[m - 1][switchPrevIdx];

        if (stayScore >= switchScore) {
          dp[m][t] = stayScore + emissions[m][t];
          backptr[m][t] = t;
        } else {
          dp[m][t] = switchScore + emissions[m][t];
          backptr[m][t] = switchPrevIdx;
        }
      }
    }

    const bestPath = new Int16Array(activeMeasureCount);
    let lastBest = 0;
    let lastBestVal = -Infinity;
    for (let t = 0; t < numStates; t++) {
      if (dp[activeMeasureCount - 1][t] > lastBestVal) {
        lastBestVal = dp[activeMeasureCount - 1][t];
        lastBest = t;
      }
    }
    bestPath[activeMeasureCount - 1] = lastBest;
    for (let m = activeMeasureCount - 2; m >= 0; m--) {
      bestPath[m] = backptr[m + 1][bestPath[m + 1]];
    }

    report(isFr ? 'Détection de la structure du morceau…' : 'Detecting song structure…');
    await this.yieldToUi();

    // Combine harmonie + basse pour la segmentation de structure
    const combinedChromas = measureHarmChromas.slice(0, activeMeasureCount).map((h, idx) => {
      const b = measureBassChromas[idx];
      const v = new Float32Array(12);
      let norm = 0;
      for (let pc = 0; pc < 12; pc++) {
        v[pc] = h[pc] * 0.65 + b[pc] * 0.35;
        norm += v[pc] * v[pc];
      }
      norm = Math.sqrt(norm);
      if (norm > 1e-6) {
        for (let pc = 0; pc < 12; pc++) v[pc] /= norm;
      }
      return v;
    });

    const sectionLabels = this.detectSongStructure(
      combinedChromas,
      measureEnergies.slice(0, activeMeasureCount),
      bestPath,
      isFr
    );

    const now = Date.now();
    const measures: SongMeasure[] = [];
    for (let m = 0; m < activeMeasureCount; m++) {
      const tpl = templates[bestPath[m]];
      const section = sectionLabels.get(m);
      measures.push({
        id: `mp3-${now}-${m}`,
        chord: tpl.symbol,
        beats: beatsPerMeasure,
        ...(m === 0 ? { keyRoot: detectedKey.keyRoot, keyScaleId: detectedKey.scaleId } : {}),
        ...(section ? { section } : {})
      });
    }

    return {
      keyRoot: detectedKey.keyRoot,
      scaleId: detectedKey.scaleId,
      measures
    };
  }

  private subtractFloorAndNormalize(vec: Float32Array, floorFactor: number): void {
    const sorted = Float32Array.from(vec).sort();
    const median = 0.5 * (sorted[5] + sorted[6]);
    const floor = median * floorFactor;

    let norm = 0;
    for (let i = 0; i < 12; i++) {
      const v = Math.max(0, vec[i] - floor);
      vec[i] = v;
      norm += v * v;
    }
    norm = Math.sqrt(norm);
    if (norm > 1e-6) {
      for (let i = 0; i < 12; i++) vec[i] /= norm;
    }
  }

  private detectSongStructure(
    chromas: Float32Array[],
    energies: number[],
    chordIndices: Int16Array,
    isFr: boolean
  ): Map<number, string> {
    const labels = new Map<number, string>();
    const totalMeasures = chromas.length;
    if (totalMeasures === 0) return labels;

    const partWord = isFr ? 'Partie' : 'Part';
    const verseWord = isFr ? 'Couplet' : 'Verse';
    const preChorusWord = isFr ? 'Pré-refrain' : 'Pre-Chorus';
    const chorusWord = isFr ? 'Refrain' : 'Chorus';
    const bridgeWord = isFr ? 'Pont' : 'Bridge';

    if (totalMeasures <= 8) {
      labels.set(0, `${partWord} A`);
      if (totalMeasures >= 8) {
        labels.set(4, `${partWord} B`);
      }
      return labels;
    }

    interface Block {
      start: number;
      end: number;
      chromaVec: Float32Array;
      chords: number[];
      energy: number;
      clusterId: number;
    }

    const blocks: Block[] = [];
    for (let start = 0; start < totalMeasures; start += 4) {
      let end = Math.min(totalMeasures, start + 4);
      if (totalMeasures - end === 1) {
        end = totalMeasures;
      }

      const len = end - start;
      const vec = new Float32Array(48);
      const chords: number[] = [];
      let eSum = 0;

      for (let slot = 0; slot < 4; slot++) {
        const mIdx = start + Math.min(slot, len - 1);
        const c = chromas[mIdx];
        for (let pc = 0; pc < 12; pc++) {
          vec[slot * 12 + pc] = c[pc];
        }
        if (slot < len) {
          chords.push(chordIndices[mIdx]);
          eSum += energies[mIdx];
        }
      }

      let norm = 0;
      for (let i = 0; i < 48; i++) norm += vec[i] * vec[i];
      norm = Math.sqrt(norm);
      if (norm > 1e-6) {
        for (let i = 0; i < 48; i++) vec[i] /= norm;
      }

      blocks.push({
        start,
        end,
        chromaVec: vec,
        chords,
        energy: Math.log1p((eSum / Math.max(1, len)) * 20),
        clusterId: -1
      });

      if (end === totalMeasures) break;
    }

    interface Cluster {
      id: number;
      centroid: Float32Array;
      chords: number[];
      avgEnergy: number;
      count: number;
    }

    const clusters: Cluster[] = [];
    const similarityThreshold = 0.72;

    const computeSimilarity = (b: Block, c: Cluster): number => {
      let chromaSim = 0;
      for (let i = 0; i < 48; i++) {
        chromaSim += b.chromaVec[i] * c.centroid[i];
      }

      const cmpLen = Math.min(b.chords.length, c.chords.length);
      let chordMatches = 0;
      for (let i = 0; i < cmpLen; i++) {
        if (b.chords[i] === c.chords[i]) chordMatches++;
      }
      const chordSim = cmpLen > 0 ? chordMatches / cmpLen : 0;

      const maxE = Math.max(b.energy, c.avgEnergy, 1e-5);
      const minE = Math.max(Math.min(b.energy, c.avgEnergy), 1e-5);
      const energySim = 1 - Math.abs(b.energy - c.avgEnergy) / maxE;
      const energyJumpPenalty = maxE / minE > 1.38 ? 0.16 : 0;

      return 0.54 * chromaSim + 0.28 * chordSim + 0.18 * energySim - energyJumpPenalty;
    };

    for (const block of blocks) {
      let bestCluster: Cluster | null = null;
      let bestSim = -Infinity;

      for (const cl of clusters) {
        const sim = computeSimilarity(block, cl);
        if (sim > bestSim) {
          bestSim = sim;
          bestCluster = cl;
        }
      }

      if (bestCluster && bestSim >= similarityThreshold) {
        block.clusterId = bestCluster.id;
        const n = bestCluster.count;
        bestCluster.avgEnergy = (bestCluster.avgEnergy * n + block.energy) / (n + 1);
        for (let i = 0; i < 48; i++) {
          bestCluster.centroid[i] = (bestCluster.centroid[i] * n + block.chromaVec[i]) / (n + 1);
        }
        let norm = 0;
        for (let i = 0; i < 48; i++) norm += bestCluster.centroid[i] * bestCluster.centroid[i];
        norm = Math.sqrt(norm);
        if (norm > 1e-6) {
          for (let i = 0; i < 48; i++) bestCluster.centroid[i] /= norm;
        }
        bestCluster.count++;
      } else {
        const newId = clusters.length;
        block.clusterId = newId;
        clusters.push({
          id: newId,
          centroid: new Float32Array(block.chromaVec),
          chords: [...block.chords],
          avgEnergy: block.energy,
          count: 1
        });
      }
    }

    for (let i = 1; i < blocks.length - 1; i++) {
      if (blocks[i - 1].clusterId === blocks[i + 1].clusterId && blocks[i].clusterId !== blocks[i - 1].clusterId) {
        const neighborCluster = clusters[blocks[i - 1].clusterId];
        if (neighborCluster && computeSimilarity(blocks[i], neighborCluster) >= 0.58) {
          blocks[i].clusterId = neighborCluster.id;
        }
      }
    }

    interface SectionSpan {
      start: number;
      end: number;
      clusterId: number;
      avgEnergy: number;
      baseRole?: string;
    }

    const sections: SectionSpan[] = [];
    for (const block of blocks) {
      const prev = sections[sections.length - 1];
      if (prev && prev.clusterId === block.clusterId && (block.end - prev.start) <= 16) {
        const prevLen = prev.end - prev.start;
        const blockLen = block.end - block.start;
        prev.avgEnergy = (prev.avgEnergy * prevLen + block.energy * blockLen) / (prevLen + blockLen);
        prev.end = block.end;
      } else {
        sections.push({
          start: block.start,
          end: block.end,
          clusterId: block.clusterId,
          avgEnergy: block.energy
        });
      }
    }

    while (sections.length > 10) {
      let bestMergeIdx = -1;
      let bestMergeSim = -Infinity;
      for (let i = 0; i < sections.length - 1; i++) {
        const lenA = sections[i].end - sections[i].start;
        const lenB = sections[i + 1].end - sections[i + 1].start;
        if (lenA + lenB > 16) continue;
        const cA = clusters[sections[i].clusterId];
        const cB = clusters[sections[i + 1].clusterId];
        let dot = 0;
        for (let k = 0; k < 48; k++) dot += cA.centroid[k] * cB.centroid[k];
        if (dot > bestMergeSim) {
          bestMergeSim = dot;
          bestMergeIdx = i;
        }
      }
      if (bestMergeIdx < 0) break;
      const a = sections[bestMergeIdx];
      const b = sections[bestMergeIdx + 1];
      const lenA = a.end - a.start;
      const lenB = b.end - b.start;
      a.avgEnergy = (a.avgEnergy * lenA + b.avgEnergy * lenB) / (lenA + lenB);
      a.end = b.end;
      if (lenB > lenA) a.clusterId = b.clusterId;
      sections.splice(bestMergeIdx + 1, 1);
    }

    if (sections.length === 1) {
      if (totalMeasures > 12) {
        for (let m = 0; m < totalMeasures; m += 8) {
          const partNum = Math.floor(m / 8) + 1;
          labels.set(m, m === 0 ? `Intro / ${partWord} 1` : `${partWord} ${partNum}`);
        }
      } else {
        labels.set(0, `${partWord} A`);
      }
      return labels;
    }

    const meanEnergy = sections.reduce((sum, s) => sum + s.avgEnergy, 0) / sections.length;
    const totalClusterFreq = new Map<number, number>();
    for (const s of sections) {
      totalClusterFreq.set(s.clusterId, (totalClusterFreq.get(s.clusterId) ?? 0) + 1);
    }

    const first = sections[0];
    const last = sections[sections.length - 1];
    const firstLen = first.end - first.start;
    const lastLen = last.end - last.start;

    if (sections.length >= 3 && firstLen <= 8 && (first.avgEnergy < meanEnergy * 0.88 || (totalClusterFreq.get(first.clusterId) ?? 0) === 1)) {
      first.baseRole = 'Intro';
    }
    if (sections.length >= 3 && lastLen <= 8 && (last.avgEnergy < meanEnergy * 0.85 || (totalClusterFreq.get(last.clusterId) ?? 0) === 1)) {
      last.baseRole = 'Outro';
    }

    const bodySections = sections.filter(s => !s.baseRole);
    const bodyStats = new Map<number, { count: number; energySum: number; firstIdx: number }>();
    bodySections.forEach((s, idx) => {
      const cur = bodyStats.get(s.clusterId) ?? { count: 0, energySum: 0, firstIdx: idx };
      cur.count++;
      cur.energySum += s.avgEnergy;
      bodyStats.set(s.clusterId, cur);
    });

    const recurringClusters = Array.from(bodyStats.entries())
      .filter(([, st]) => st.count >= 2)
      .map(([cid, st]) => ({ cid, count: st.count, avgEnergy: st.energySum / st.count, firstIdx: st.firstIdx }));

    let refrainClusterId: number | null = null;
    let coupletClusterId: number | null = null;
    const clusterRoleMap = new Map<number, string>();

    if (recurringClusters.length >= 2) {
      const byEnergy = [...recurringClusters].sort((a, b) => b.avgEnergy - a.avgEnergy);
      refrainClusterId = byEnergy[0].cid;
      clusterRoleMap.set(refrainClusterId, chorusWord);

      const nonRefrain = recurringClusters
        .filter(c => c.cid !== refrainClusterId)
        .sort((a, b) => a.firstIdx - b.firstIdx);
      coupletClusterId = nonRefrain[0].cid;
      clusterRoleMap.set(coupletClusterId, verseWord);

      for (const extra of nonRefrain.slice(1)) {
        const idxInSections = sections
          .map((s, idx) => (s.clusterId === extra.cid && !s.baseRole ? idx : -1))
          .filter(idx => idx >= 0);
        const precedesRefrain = idxInSections.length > 0 && idxInSections.every(idx => sections[idx + 1]?.clusterId === refrainClusterId);
        clusterRoleMap.set(extra.cid, precedesRefrain ? preChorusWord : 'Interlude');
      }
    } else if (recurringClusters.length === 1) {
      const only = recurringClusters[0];
      if (only.avgEnergy >= meanEnergy * 1.03) {
        refrainClusterId = only.cid;
        clusterRoleMap.set(only.cid, chorusWord);
      } else {
        coupletClusterId = only.cid;
        clusterRoleMap.set(only.cid, verseWord);
      }
    }

    let extraLetterCode = 67;
    sections.forEach((sec, idx) => {
      if (sec.baseRole) return;
      const mapped = clusterRoleMap.get(sec.clusterId);
      if (mapped) {
        sec.baseRole = mapped;
        return;
      }

      const progressRatio = idx / Math.max(1, sections.length - 1);
      if (coupletClusterId === null && progressRatio < 0.55) {
        sec.baseRole = verseWord;
      } else if (refrainClusterId === null && sec.avgEnergy >= meanEnergy * 1.06) {
        sec.baseRole = chorusWord;
      } else if (progressRatio >= 0.45 && idx < sections.length - 1) {
        sec.baseRole = bridgeWord;
      } else {
        const letter = String.fromCharCode(Math.min(90, extraLetterCode++));
        sec.baseRole = `${partWord} ${letter}`;
      }
    });

    const roleTotals = new Map<string, number>();
    for (const s of sections) {
      const r = s.baseRole || partWord;
      roleTotals.set(r, (roleTotals.get(r) ?? 0) + 1);
    }

    const roleCounters = new Map<string, number>();
    for (const s of sections) {
      const r = s.baseRole || partWord;
      const total = roleTotals.get(r) ?? 1;
      const count = (roleCounters.get(r) ?? 0) + 1;
      roleCounters.set(r, count);
      const finalLabel = total > 1 ? `${r} ${count}` : r;
      labels.set(s.start, finalLabel);
    }

    return labels;
  }

  private resolveFixedKey(rootStr: string, scaleId: string): { rootPc: number; keyRoot: string; scaleId: string } {
    const map: Record<string, number> = {
      'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
      'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8,
      'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11
    };
    const clean = rootStr.trim().replace('♯', '#').replace('♭', 'b');
    const rootPc = map[clean] ?? 0;
    return { rootPc, keyRoot: clean in map ? clean : 'C', scaleId };
  }

  private estimateKey(chroma: Float32Array): { rootPc: number; keyRoot: string; scaleId: string } {
    let bestCorr = -Infinity;
    let bestRoot = 0;
    let bestScale: 'major' | 'natural_minor' = 'major';

    const meanC = chroma.reduce((a, b) => a + b, 0) / 12;

    const correlate = (profile: number[], rootPc: number): number => {
      const meanP = profile.reduce((a, b) => a + b, 0) / 12;
      let num = 0;
      let denC = 0;
      let denP = 0;
      for (let i = 0; i < 12; i++) {
        const dc = chroma[(rootPc + i) % 12] - meanC;
        const dp = profile[i] - meanP;
        num += dc * dp;
        denC += dc * dc;
        denP += dp * dp;
      }
      const denom = Math.sqrt(denC * denP);
      return denom > 1e-9 ? num / denom : 0;
    };

    for (let root = 0; root < 12; root++) {
      const majCorr = correlate(MAJOR_PROFILE, root);
      if (majCorr > bestCorr) {
        bestCorr = majCorr;
        bestRoot = root;
        bestScale = 'major';
      }
      const minCorr = correlate(MINOR_PROFILE, root);
      if (minCorr > bestCorr) {
        bestCorr = minCorr;
        bestRoot = root;
        bestScale = 'natural_minor';
      }
    }

    const keyRoot = bestScale === 'major' ? MAJOR_ROOT_SPELLING[bestRoot] : MINOR_ROOT_SPELLING[bestRoot];
    return { rootPc: bestRoot, keyRoot, scaleId: bestScale };
  }

  private buildChordTemplates(preferFlats: boolean): ChordTemplate[] {
    const rootNames = preferFlats ? FLAT_ROOTS : SHARP_ROOTS;
    const specs: { quality: ChordTemplate['quality']; suffix: string; intervals: number[]; weights: number[]; isSeventh: boolean }[] = [
      { quality: 'maj', suffix: '', intervals: [0, 4, 7], weights: [1.0, 0.85, 0.9], isSeventh: false },
      { quality: 'min', suffix: 'm', intervals: [0, 3, 7], weights: [1.0, 0.85, 0.9], isSeventh: false },
      { quality: '7', suffix: '7', intervals: [0, 4, 7, 10], weights: [1.0, 0.8, 0.85, 0.65], isSeventh: true },
      { quality: 'm7', suffix: 'm7', intervals: [0, 3, 7, 10], weights: [1.0, 0.8, 0.85, 0.65], isSeventh: true }
    ];

    const templates: ChordTemplate[] = [];
    for (let rootPc = 0; rootPc < 12; rootPc++) {
      for (const spec of specs) {
        const vector = new Float32Array(12);
        const pitchClasses = spec.intervals.map(i => (rootPc + i) % 12);
        pitchClasses.forEach((pc, idx) => {
          vector[pc] = spec.weights[idx];
        });
        let norm = 0;
        for (let i = 0; i < 12; i++) norm += vector[i] * vector[i];
        norm = Math.sqrt(norm);
        for (let i = 0; i < 12; i++) vector[i] /= norm;

        templates.push({
          rootPc,
          quality: spec.quality,
          symbol: `${rootNames[rootPc]}${spec.suffix}`,
          pitchClasses,
          vector,
          isSeventh: spec.isSeventh
        });
      }
    }
    return templates;
  }

  private buildHannWindow(size: number): Float32Array {
    const win = new Float32Array(size);
    const factor = (2 * Math.PI) / (size - 1);
    for (let i = 0; i < size; i++) {
      win[i] = 0.5 * (1 - Math.cos(factor * i));
    }
    return win;
  }

  private fftInPlace(re: Float32Array, im: Float32Array): void {
    const n = re.length;
    let j = 0;
    for (let i = 0; i < n; i++) {
      if (i < j) {
        const tr = re[i]; re[i] = re[j]; re[j] = tr;
        const ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
      let m = n >> 1;
      while (m >= 1 && j >= m) {
        j -= m;
        m >>= 1;
      }
      j += m;
    }

    for (let len = 2; len <= n; len <<= 1) {
      const half = len >> 1;
      const angle = (-2 * Math.PI) / len;
      const wStepRe = Math.cos(angle);
      const wStepIm = Math.sin(angle);

      for (let i = 0; i < n; i += len) {
        let wRe = 1;
        let wIm = 0;
        for (let k = 0; k < half; k++) {
          const uIdx = i + k;
          const vIdx = uIdx + half;
          const tRe = wRe * re[vIdx] - wIm * im[vIdx];
          const tIm = wRe * im[vIdx] + wIm * re[vIdx];
          re[vIdx] = re[uIdx] - tRe;
          im[vIdx] = im[uIdx] - tIm;
          re[uIdx] += tRe;
          im[uIdx] += tIm;

          const nextWRe = wRe * wStepRe - wIm * wStepIm;
          wIm = wRe * wStepIm + wIm * wStepRe;
          wRe = nextWRe;
        }
      }
    }
  }
}
