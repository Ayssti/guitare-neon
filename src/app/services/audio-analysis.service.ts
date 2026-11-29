import { Injectable } from '@angular/core';
import { SongMeasure } from '../models/music.models';
import { UiLang } from './i18n.service';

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
    const { samples, sampleRate } = this.downsampleToMono(audioBuffer, 11025);

    return this.analyzeMonoSamples(samples, sampleRate, duration, {
      ...options,
      beatsPerMeasure,
      onProgress: report
    });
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

  private downsampleToMono(buffer: AudioBuffer, targetRate: number): { samples: Float32Array; sampleRate: number } {
    const numChannels = buffer.numberOfChannels;
    const srcLen = buffer.length;
    const srcRate = buffer.sampleRate;
    const factor = Math.max(1, Math.round(srcRate / targetRate));
    const dstLen = Math.floor(srcLen / factor);
    const mono = new Float32Array(dstLen);

    const channels: Float32Array[] = [];
    for (let c = 0; c < numChannels; c++) {
      channels.push(buffer.getChannelData(c));
    }

    const invFactorChannels = 1 / (factor * numChannels);
    for (let i = 0; i < dstLen; i++) {
      const base = i * factor;
      let sum = 0;
      for (let k = 0; k < factor; k++) {
        const idx = base + k;
        for (let c = 0; c < numChannels; c++) {
          sum += channels[c][idx];
        }
      }
      mono[i] = sum * invFactorChannels;
    }

    return { samples: mono, sampleRate: srcRate / factor };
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
