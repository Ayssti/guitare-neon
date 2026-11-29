import { Injectable } from '@angular/core';
import { InstrumentMode } from '../models/music.models';

@Injectable({ providedIn: 'root' })
export class AudioEngineService {
  private ctx: AudioContext | null = null;
  private instrument: InstrumentMode = 'guitar';
  private activeBassVoice: { gain: GainNode; oscs: OscillatorNode[] } | null = null;

  setInstrument(mode: InstrumentMode): void {
    this.instrument = mode;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /**
   * Synthèse de note adaptée à l'instrument actif (guitare ou piano)
   */
  playNote(midi: number, duration = 1.4, delay = 0, volume = 0.22, mode?: InstrumentMode): void {
    const activeMode = mode ?? this.instrument;
    if (activeMode === 'piano') {
      this.playPianoNote(midi, duration, delay, volume);
      return;
    }

    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const freq = this.midiToFreq(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq, now);
    osc2.detune.setValueAtTime(3, now);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.28, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freq * 6, 4200), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 280), now + duration * 0.85);
    filter.Q.setValueAtTime(1.2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  /**
   * Synthèse piano acoustique douce (fondamentale + harmoniques 2/3 avec attaque marteau)
   */
  private playPianoNote(midi: number, duration = 1.6, delay = 0, volume = 0.2): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const freq = this.midiToFreq(midi);

    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freq * 8, 6200), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.8, 420), now + duration * 0.75);

    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(volume, now + 0.006);
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.42, now + 0.18);
    masterGain.gain.exponentialRampToValueAtTime(0.0007, now + duration);

    const harmonics: { mult: number; type: OscillatorType; amp: number }[] = [
      { mult: 1, type: 'triangle', amp: 0.75 },
      { mult: 2, type: 'sine', amp: 0.25 },
      { mult: 3, type: 'sine', amp: 0.1 }
    ];

    harmonics.forEach(h => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = h.type;
      osc.frequency.setValueAtTime(freq * h.mult, now);
      g.gain.setValueAtTime(h.amp, now);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);
  }

  playChordStrum(midiNotes: number[], arpeggioStep = 0.045, duration = 1.8, mode?: InstrumentMode): void {
    const activeMode = mode ?? this.instrument;
    const step = activeMode === 'piano' ? Math.min(arpeggioStep, 0.018) : arpeggioStep;
    const sorted = [...midiNotes].sort((a, b) => a - b);
    sorted.forEach((midi, idx) => {
      this.playNote(midi, duration, idx * step, activeMode === 'piano' ? 0.14 : 0.16, activeMode);
    });
  }

  playScaleSequence(midiNotes: number[], stepSeconds = 0.28, mode?: InstrumentMode): void {
    midiNotes.forEach((midi, idx) => {
      this.playNote(midi, stepSeconds * 1.6, idx * stepSeconds, 0.18, mode);
    });
  }

  /**
   * Synthèse de basse chaude avec long decay/sustain et transition douce (monophonique).
   */
  playBassNote(midi: number, duration = 1.8, delay = 0, volume = 0.34): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const freq = this.midiToFreq(midi);

    // Coupe en douceur la note de basse précédente pour permettre un long decay sans bouillie sonore
    if (this.activeBassVoice && delay === 0) {
      const prev = this.activeBassVoice;
      try {
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setTargetAtTime(0.0001, now, 0.035);
        prev.oscs.forEach(o => {
          try { o.stop(now + 0.14); } catch { /* already stopped */ }
        });
      } catch {
        // ignore
      }
      this.activeBassVoice = null;
    }

    const effectiveDur = Math.max(duration, 1.35);
    const subOsc = ctx.createOscillator();
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    subOsc.type = 'triangle';
    bodyOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(freq, now);
    bodyOsc.frequency.setValueAtTime(freq, now);

    bodyGain.gain.setValueAtTime(0.42, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freq * 6, 860), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.2, 220), now + Math.min(effectiveDur * 0.65, 1.1));
    filter.Q.setValueAtTime(1.2, now);

    // Enveloppe ample : attaque souple + long sustain/decay naturel
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(volume * 0.72, now + effectiveDur * 0.45);
    gain.gain.exponentialRampToValueAtTime(volume * 0.35, now + effectiveDur * 0.82);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + effectiveDur);

    subOsc.connect(filter);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    subOsc.start(now);
    bodyOsc.start(now);
    subOsc.stop(now + effectiveDur + 0.06);
    bodyOsc.stop(now + effectiveDur + 0.06);

    if (delay === 0) {
      this.activeBassVoice = { gain, oscs: [subOsc, bodyOsc] };
    }
  }

  playMetronomeClick(accent = false): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 1200 : 820, now);
    gain.gain.setValueAtTime(accent ? 0.18 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}
