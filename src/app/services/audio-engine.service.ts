import { Injectable } from '@angular/core';
import { InstrumentMode } from '../models/music.models';
import { ProgressionStyleId } from './music-theory.service';

@Injectable({ providedIn: 'root' })
export class AudioEngineService {
  private ctx: AudioContext | null = null;
  private instrument: InstrumentMode = 'guitar';
  private activeBassVoice: { gain: GainNode; oscs: OscillatorNode[] } | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterBus: GainNode | null = null;
  private reverbInput: GainNode | null = null;

  setInstrument(mode: InstrumentMode): void {
    this.instrument = mode;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.initMasterChain(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Bus master studio : léger compresseur de colle + réverbe room stéréo procédurale douce.
   */
  private initMasterChain(ctx: AudioContext): void {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, ctx.currentTime);
    compressor.knee.setValueAtTime(14, ctx.currentTime);
    compressor.ratio.setValueAtTime(3, ctx.currentTime);
    compressor.attack.setValueAtTime(0.008, ctx.currentTime);
    compressor.release.setValueAtTime(0.16, ctx.currentTime);

    const masterOut = ctx.createGain();
    masterOut.gain.setValueAtTime(0.92, ctx.currentTime);

    const dryBus = ctx.createGain();
    dryBus.gain.setValueAtTime(1, ctx.currentTime);
    dryBus.connect(compressor);
    compressor.connect(masterOut);
    masterOut.connect(ctx.destination);

    // Réverbe room stéréo chaleureuse (impulsion amortie dans les aigus)
    const convolver = ctx.createConvolver();
    convolver.buffer = this.createRoomImpulse(ctx, 1.25, 2.8);

    const reverbFilter = ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.setValueAtTime(3200, ctx.currentTime);

    const reverbReturn = ctx.createGain();
    reverbReturn.gain.setValueAtTime(0.26, ctx.currentTime);

    const revIn = ctx.createGain();
    revIn.gain.setValueAtTime(1, ctx.currentTime);
    revIn.connect(convolver);
    convolver.connect(reverbFilter);
    reverbFilter.connect(reverbReturn);
    reverbReturn.connect(compressor);

    this.masterBus = dryBus;
    this.reverbInput = revIn;
  }

  private createRoomImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        // Léger passe-bas pour une réverbe boisée et chaleureuse
        lp = lp * 0.62 + white * 0.38;
        data[i] = lp * env;
      }
    }
    return impulse;
  }

  private routeToMaster(ctx: AudioContext, node: AudioNode, reverbAmount = 0.22, pan = 0): void {
    const bus = this.masterBus ?? ctx.destination;
    let out: AudioNode = node;
    if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.7, Math.min(0.7, pan)), ctx.currentTime);
      node.connect(panner);
      out = panner;
    }
    out.connect(bus);
    if (this.reverbInput && reverbAmount > 0.005) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(reverbAmount, ctx.currentTime);
      out.connect(send);
      send.connect(this.reverbInput);
    }
  }

  midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /**
   * Synthèse de note adaptée à l'instrument actif (guitare acoustique/électrique chaleureuse ou piano)
   */
  playNote(midi: number, duration = 1.4, delay = 0, volume = 0.22, mode?: InstrumentMode, pan = 0): void {
    const activeMode = mode ?? this.instrument;
    if (activeMode === 'piano') {
      this.playPianoNote(midi, duration, delay, volume, pan);
      return;
    }
    if (activeMode === 'bass') {
      this.playElectricBassNote(midi, duration, delay, volume, pan);
      return;
    }

    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const freq = this.midiToFreq(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const bodyPeak = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc3.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq, now);
    osc2.detune.setValueAtTime(4.5, now);
    osc3.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.24, now);
    const osc3Gain = ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.14, now);
    osc3Gain.gain.exponentialRampToValueAtTime(0.01, now + Math.min(duration * 0.4, 0.45));

    // Léger transitoire de médiator / doigt sur l'attaque
    const pluck = ctx.createBufferSource();
    pluck.buffer = this.getNoiseBuffer(ctx);
    const pluckFilter = ctx.createBiquadFilter();
    pluckFilter.type = 'bandpass';
    pluckFilter.frequency.setValueAtTime(Math.min(freq * 4, 2800), now);
    pluckFilter.Q.setValueAtTime(1.6, now);
    const pluckGain = ctx.createGain();
    pluckGain.gain.setValueAtTime(volume * 0.24, now);
    pluckGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.018);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freq * 6.5, 4400), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.45, 300), now + duration * 0.85);
    filter.Q.setValueAtTime(1.0, now);

    // Chaleur de caisse bois autour de 240 Hz
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.setValueAtTime(240, now);
    bodyPeak.Q.setValueAtTime(1.2, now);
    bodyPeak.gain.setValueAtTime(2.8, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(volume * 0.62, now + 0.19);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    osc3.connect(osc3Gain);
    osc3Gain.connect(filter);
    pluck.connect(pluckFilter);
    pluckFilter.connect(pluckGain);
    pluckGain.connect(filter);

    filter.connect(bodyPeak);
    bodyPeak.connect(gain);
    this.routeToMaster(ctx, gain, 0.24, pan);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    pluck.start(now);
    osc1.stop(now + duration + 0.06);
    osc2.stop(now + duration + 0.06);
    osc3.stop(now + duration + 0.06);
    pluck.stop(now + 0.03);
  }

  /**
   * Synthèse piano acoustique riche (fondamentale + harmoniques 2/3/4 avec attaque feutrée)
   */
  private playPianoNote(midi: number, duration = 1.6, delay = 0, volume = 0.2, pan = 0): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const freq = this.midiToFreq(midi);

    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freq * 7.5, 5800), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.6, 380), now + duration * 0.78);

    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(volume, now + 0.007);
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.52, now + 0.24);
    masterGain.gain.exponentialRampToValueAtTime(0.0007, now + duration);

    const harmonics: { mult: number; type: OscillatorType; amp: number; detune: number }[] = [
      { mult: 1, type: 'triangle', amp: 0.72, detune: -2 },
      { mult: 1, type: 'sine', amp: 0.28, detune: 2.5 },
      { mult: 2, type: 'sine', amp: 0.24, detune: 0 },
      { mult: 3, type: 'sine', amp: 0.09, detune: 0 }
    ];

    harmonics.forEach(h => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = h.type;
      osc.frequency.setValueAtTime(freq * h.mult, now);
      if (h.detune) osc.detune.setValueAtTime(h.detune, now);
      g.gain.setValueAtTime(h.amp, now);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });

    filter.connect(masterGain);
    this.routeToMaster(ctx, masterGain, 0.28, pan);
  }

  /**
   * Synthèse Piano Électrique / Rhodes chaleureux (idéal Jazz, Neo-Soul, Lo-Fi, Funk)
   */
  playElectricPianoNote(midi: number, duration = 1.6, delay = 0, volume = 0.14, warmDark = false, pan = 0): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const freq = this.midiToFreq(midi);

    const bodyOsc1 = ctx.createOscillator();
    const bodyOsc2 = ctx.createOscillator();
    const tineOsc = ctx.createOscillator();
    const tineGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    bodyOsc1.type = 'sine';
    bodyOsc2.type = 'triangle';
    bodyOsc1.frequency.setValueAtTime(freq, now);
    bodyOsc2.frequency.setValueAtTime(freq, now);
    bodyOsc2.detune.setValueAtTime(5.5, now);

    const body2Gain = ctx.createGain();
    body2Gain.gain.setValueAtTime(0.24, now);

    // Tine métallique doux à l'attaque (caractéristique Rhodes)
    tineOsc.type = 'sine';
    tineOsc.frequency.setValueAtTime(freq * (warmDark ? 2 : 3), now);
    tineGain.gain.setValueAtTime(warmDark ? 0.16 : 0.22, now);
    tineGain.gain.exponentialRampToValueAtTime(0.002, now + 0.16);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(warmDark ? 1550 : 2800, now);
    filter.frequency.exponentialRampToValueAtTime(warmDark ? 680 : 1200, now + duration * 0.8);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(volume * 0.7, now + 0.26);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    bodyOsc1.connect(filter);
    bodyOsc2.connect(body2Gain);
    body2Gain.connect(filter);
    tineOsc.connect(tineGain);
    tineGain.connect(filter);
    filter.connect(gain);

    this.routeToMaster(ctx, gain, warmDark ? 0.36 : 0.3, pan);

    bodyOsc1.start(now);
    bodyOsc2.start(now);
    tineOsc.start(now);
    bodyOsc1.stop(now + duration + 0.06);
    bodyOsc2.stop(now + duration + 0.06);
    tineOsc.stop(now + 0.2);
  }

  /**
   * Synthèse de basse électrique chaleureuse (fondamentale ronde + harmonique grave + attaque au doigt)
   */
  private playElectricBassNote(midi: number, duration = 1.45, delay = 0, volume = 0.28, pan = 0): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const freq = this.midiToFreq(midi);

    const subOsc = ctx.createOscillator();
    const bodyOsc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    subOsc.type = 'sine';
    bodyOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq, now);
    bodyOsc.frequency.setValueAtTime(freq, now);
    bodyOsc.detune.setValueAtTime(2.5, now);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.55, now);

    // Léger bruit d'attaque de corde au doigt
    const pluck = ctx.createBufferSource();
    pluck.buffer = this.getNoiseBuffer(ctx);
    const pluckFilter = ctx.createBiquadFilter();
    pluckFilter.type = 'bandpass';
    pluckFilter.frequency.setValueAtTime(Math.min(1400, freq * 6), now);
    pluckFilter.Q.setValueAtTime(1.2, now);
    const pluckGain = ctx.createGain();
    pluckGain.gain.setValueAtTime(volume * 0.14, now);
    pluckGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.1, now);
    filter.frequency.setValueAtTime(Math.min(1800, Math.max(420, freq * 8)), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 2.4), now + Math.min(duration * 0.75, 0.9));

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume * 1.15, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(volume * 0.72, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    subOsc.connect(filter);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(filter);
    pluck.connect(pluckFilter);
    pluckFilter.connect(pluckGain);
    pluckGain.connect(filter);
    filter.connect(gain);

    this.routeToMaster(ctx, gain, 0.08, pan);

    subOsc.start(now);
    bodyOsc.start(now);
    pluck.start(now);
    subOsc.stop(now + duration + 0.05);
    bodyOsc.stop(now + duration + 0.05);
    pluck.stop(now + 0.04);
  }

  /**
   * Joue un accord d'accompagnement dont le timbre, le placement stéréo et la dynamique
   * s'adaptent au style actif (Rhodes velouté en Jazz/Neo-Soul/Lo-Fi, guitare chaude en Blues/Rock/Bossa…).
   */
  playBackingChord(
    midiNotes: number[],
    style: ProgressionStyleId,
    duration = 1.4,
    delay = 0,
    volume = 0.12
  ): void {
    const sorted = [...midiNotes].sort((a, b) => a - b);
    const useRhodes =
      style === 'neosoul' ||
      style === 'lofi' ||
      (style === 'jazz' && this.instrument === 'piano') ||
      (style === 'jazz' && duration > 0.75);

    const spreadStep =
      style === 'funk' ? 0.012 :
      style === 'bossa' ? 0.022 :
      useRhodes ? 0.018 : 0.032;

    const chordDur = style === 'funk' ? duration + 0.1 : duration * 1.16 + 0.18;

    sorted.forEach((midi, idx) => {
      const pan = sorted.length > 1 ? ((idx / (sorted.length - 1)) - 0.5) * 0.45 : 0;
      const noteDelay = delay + idx * spreadStep;
      if (useRhodes) {
        this.playElectricPianoNote(midi, chordDur, noteDelay, volume, style === 'lofi', pan);
      } else {
        const compMode: InstrumentMode =
          style === 'bossa' || style === 'rock' || style === 'funk' || this.instrument === 'bass'
            ? 'guitar'
            : this.instrument;
        this.playNote(midi, chordDur, noteDelay, volume, compMode, pan);
      }
    });
  }

  playChordStrum(midiNotes: number[], arpeggioStep = 0.045, duration = 1.8, mode?: InstrumentMode): void {
    const activeMode = mode ?? this.instrument;
    const step = activeMode === 'piano'
      ? Math.min(arpeggioStep, 0.018)
      : activeMode === 'bass'
        ? Math.max(arpeggioStep, 0.085)
        : arpeggioStep;
    const sorted = [...midiNotes].sort((a, b) => a - b);
    sorted.forEach((midi, idx) => {
      const pan = sorted.length > 1 ? ((idx / (sorted.length - 1)) - 0.5) * 0.4 : 0;
      this.playNote(midi, duration, idx * step, activeMode === 'piano' ? 0.14 : 0.15, activeMode, pan);
    });
  }

  playScaleSequence(midiNotes: number[], stepSeconds = 0.28, mode?: InstrumentMode): void {
    midiNotes.forEach((midi, idx) => {
      this.playNote(midi, stepSeconds * 1.6, idx * stepSeconds, 0.18, mode);
    });
  }

  /**
   * Synthèse de basse chaude (sub ronde + corps boisé + léger doigté à l'attaque, monophonique).
   */
  playBassNote(midi: number, duration = 1.8, delay = 0, volume = 0.34): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const freq = this.midiToFreq(midi);

    if (this.activeBassVoice && delay === 0) {
      const prev = this.activeBassVoice;
      try {
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setTargetAtTime(0.0001, now, 0.032);
        prev.oscs.forEach(o => {
          try { o.stop(now + 0.13); } catch { /* already stopped */ }
        });
      } catch {
        // ignore
      }
      this.activeBassVoice = null;
    }

    const effectiveDur = Math.max(duration, 1.35);
    const subOsc = ctx.createOscillator();
    const triOsc = ctx.createOscillator();
    const bodyOsc = ctx.createOscillator();
    const triGain = ctx.createGain();
    const bodyGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    subOsc.type = 'sine';
    triOsc.type = 'triangle';
    bodyOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(freq, now);
    triOsc.frequency.setValueAtTime(freq, now);
    bodyOsc.frequency.setValueAtTime(freq, now);

    triGain.gain.setValueAtTime(0.55, now);
    bodyGain.gain.setValueAtTime(0.28, now);

    // Légère attaque doigt sur corde basse
    const thumb = ctx.createBufferSource();
    thumb.buffer = this.getNoiseBuffer(ctx);
    const thumbFilter = ctx.createBiquadFilter();
    thumbFilter.type = 'lowpass';
    thumbFilter.frequency.setValueAtTime(420, now);
    const thumbGain = ctx.createGain();
    thumbGain.gain.setValueAtTime(volume * 0.25, now);
    thumbGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freq * 6.2, 820), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.1, 200), now + Math.min(effectiveDur * 0.65, 1.05));
    filter.Q.setValueAtTime(1.0, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(volume * 0.74, now + effectiveDur * 0.45);
    gain.gain.exponentialRampToValueAtTime(volume * 0.36, now + effectiveDur * 0.82);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + effectiveDur);

    subOsc.connect(filter);
    triOsc.connect(triGain);
    triGain.connect(filter);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(filter);
    thumb.connect(thumbFilter);
    thumbFilter.connect(thumbGain);
    thumbGain.connect(filter);
    filter.connect(gain);

    // Basse quasi-sèche pour garder des graves fermes et propres
    this.routeToMaster(ctx, gain, 0.04, 0);

    subOsc.start(now);
    triOsc.start(now);
    bodyOsc.start(now);
    thumb.start(now);
    subOsc.stop(now + effectiveDur + 0.06);
    triOsc.stop(now + effectiveDur + 0.06);
    bodyOsc.stop(now + effectiveDur + 0.06);
    thumb.stop(now + 0.03);

    if (delay === 0) {
      this.activeBassVoice = { gain, oscs: [subOsc, triOsc, bodyOsc] };
    }
  }

  playMetronomeClick(accent = false, volumeScale = 1): void {
    if (volumeScale <= 0) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 1200 : 820, now);
    gain.gain.setValueAtTime((accent ? 0.16 : 0.09) * volumeScale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

    osc.connect(gain);
    this.routeToMaster(ctx, gain, 0.05, 0);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  playKick(delay = 0, volume = 0.4): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    this.routeToMaster(ctx, gain, 0.05, 0);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playSnare(delay = 0, volume = 0.18, soft = false): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(soft ? 1350 : 1950, now);
    filter.Q.setValueAtTime(soft ? 1.2 : 0.9, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(volume, now + 0.003);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (soft ? 0.11 : 0.14));

    noise.connect(filter);
    filter.connect(nGain);
    this.routeToMaster(ctx, nGain, 0.2, 0.06);
    noise.start(now);
    noise.stop(now + 0.16);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(soft ? 170 : 195, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
    oGain.gain.setValueAtTime(volume * 0.6, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(oGain);
    this.routeToMaster(ctx, oGain, 0.14, 0.06);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playHiHat(delay = 0, open = false, volume = 0.08): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const dur = open ? 0.2 : 0.048;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7200, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    noise.connect(hp);
    hp.connect(gain);
    this.routeToMaster(ctx, gain, 0.15, -0.18);
    noise.start(now);
    noise.stop(now + dur + 0.015);
  }

  playRide(delay = 0, volume = 0.072): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(5400, now);
    bp.Q.setValueAtTime(2.3, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);

    noise.connect(bp);
    bp.connect(gain);
    this.routeToMaster(ctx, gain, 0.22, 0.24);
    noise.start(now);
    noise.stop(now + 0.26);
  }

  playRimshot(delay = 0, volume = 0.15): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.025);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.Q.setValueAtTime(2.5, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);

    osc.connect(bp);
    bp.connect(gain);
    this.routeToMaster(ctx, gain, 0.2, 0.12);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /**
   * Pattern de batterie Web Audio adapté aux 8 styles d'improvisation.
   */
  playStyleDrumBeat(style: ProgressionStyleId, beat: number, beatSec: number, volumeScale = 1): void {
    if (volumeScale <= 0) return;
    const v = Math.max(0, Math.min(1.4, volumeScale));
    const half = beatSec * 0.5;
    const sixteenth = beatSec * 0.25;
    const swing = beatSec * 0.66;

    if (style === 'jazz') {
      this.playRide(0, (beat === 0 ? 0.08 : 0.065) * v);
      if (beat === 1 || beat === 3) {
        this.playRide(swing, 0.05 * v);
        this.playHiHat(0, false, 0.09 * v);
      }
      if (beat === 0) this.playKick(0, 0.22 * v);
      else if (beat === 2) this.playKick(0, 0.15 * v);
    } else if (style === 'blues') {
      this.playHiHat(0, false, 0.08 * v);
      this.playHiHat(swing, false, 0.052 * v);
      if (beat === 0 || beat === 2) this.playKick(0, 0.35 * v);
      if (beat === 1 || beat === 3) this.playSnare(0, 0.18 * v);
      if (beat === 3) this.playKick(swing, 0.22 * v);
    } else if (style === 'bossa') {
      this.playRide(0, 0.048 * v);
      this.playRide(half, 0.032 * v);
      if (beat === 0 || beat === 2) this.playKick(0, 0.3 * v);
      if (beat === 1 || beat === 3) this.playKick(half, 0.22 * v);
      if (beat === 0) {
        this.playRimshot(0, 0.13 * v);
        this.playRimshot(half, 0.1 * v);
      } else if (beat === 1) {
        this.playRimshot(half, 0.12 * v);
      } else if (beat === 3) {
        this.playRimshot(0, 0.13 * v);
      }
    } else if (style === 'neosoul') {
      this.playHiHat(0, false, 0.072 * v);
      this.playHiHat(beatSec * 0.56, false, 0.042 * v);
      if (beat === 0) {
        this.playKick(0, 0.36 * v);
      } else if (beat === 1) {
        this.playSnare(0, 0.14 * v, true);
        this.playRimshot(0, 0.11 * v);
        this.playKick(beatSec * 0.58, 0.25 * v);
      } else if (beat === 2) {
        this.playKick(beatSec * 0.56, 0.24 * v);
      } else if (beat === 3) {
        this.playSnare(0, 0.16 * v, true);
        this.playRimshot(0, 0.12 * v);
      }
    } else if (style === 'funk') {
      // Groove 16e serré avec ghost notes de caisse claire et charley ouvert fin de mesure
      this.playHiHat(0, false, 0.08 * v);
      this.playHiHat(sixteenth, false, 0.035 * v);
      this.playHiHat(half, false, 0.065 * v);
      this.playHiHat(half + sixteenth, beat === 3, (beat === 3 ? 0.065 : 0.035) * v);
      if (beat === 0) {
        this.playKick(0, 0.4 * v);
        this.playKick(half + sixteenth, 0.24 * v);
      } else if (beat === 1) {
        this.playSnare(0, 0.2 * v);
        this.playSnare(half + sixteenth, 0.07 * v, true);
      } else if (beat === 2) {
        this.playKick(half, 0.34 * v);
        this.playSnare(sixteenth, 0.06 * v, true);
      } else if (beat === 3) {
        this.playSnare(0, 0.21 * v);
      }
    } else if (style === 'rock') {
      // Groove rock droit et entraînant
      this.playHiHat(0, false, 0.09 * v);
      this.playHiHat(half, false, 0.065 * v);
      if (beat === 0) {
        this.playKick(0, 0.42 * v);
      } else if (beat === 1) {
        this.playSnare(0, 0.22 * v);
      } else if (beat === 2) {
        this.playKick(0, 0.38 * v);
        this.playKick(half, 0.32 * v);
      } else if (beat === 3) {
        this.playSnare(0, 0.22 * v);
      }
    } else if (style === 'lofi') {
      // Lo-Fi feutré : kick doux, rim/snare étouffé, charley détendu
      this.playHiHat(0, false, 0.048 * v);
      this.playHiHat(beatSec * 0.54, false, 0.03 * v);
      if (beat === 0) {
        this.playKick(0, 0.34 * v);
      } else if (beat === 1) {
        this.playSnare(0, 0.12 * v, true);
        this.playRimshot(0, 0.08 * v);
      } else if (beat === 2) {
        this.playKick(beatSec * 0.52, 0.28 * v);
      } else if (beat === 3) {
        this.playSnare(0, 0.13 * v, true);
      }
    } else {
      // Pop
      this.playHiHat(0, false, 0.08 * v);
      this.playHiHat(half, false, 0.052 * v);
      if (beat === 0 || beat === 2) this.playKick(0, 0.37 * v);
      if (beat === 2) this.playKick(half, 0.25 * v);
      if (beat === 1 || beat === 3) this.playSnare(0, 0.19 * v);
    }
  }
}
