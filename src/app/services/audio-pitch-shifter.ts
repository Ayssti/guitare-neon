/**
 * Pitch-shifter temps réel Web Audio API (double ligne à retard modulée + crossfade sin²/cos²).
 * Permet de transposer un fichier MP3 de ±12 demi-tons sans modifier son tempo,
 * avec bypass transparent (latence nulle) lorsque semitones === 0.
 */
export class AudioPitchShifter {
  private ctx: AudioContext;
  private source: MediaElementAudioSourceNode;
  private masterGain: GainNode;
  private dryGain: GainNode;
  private wetGain: GainNode;

  private delay1: DelayNode;
  private delay2: DelayNode;
  private tapGain1: GainNode;
  private tapGain2: GainNode;

  private modSource: AudioBufferSourceNode | null = null;
  private modSplitter: ChannelSplitterNode | null = null;
  private currentSemitones = 0;

  private readonly windowSec = 0.068; // 68 ms : compromis fluide pour accords guitare/piano

  constructor(audioEl: HTMLAudioElement, initialVolume = 0.85) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.source = this.ctx.createMediaElementSource(audioEl);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = initialVolume;

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 1;

    this.wetGain = this.ctx.createGain();
    this.wetGain.gain.value = 0;

    this.delay1 = this.ctx.createDelay(0.25);
    this.delay2 = this.ctx.createDelay(0.25);
    this.delay1.delayTime.value = 0;
    this.delay2.delayTime.value = 0;

    this.tapGain1 = this.ctx.createGain();
    this.tapGain2 = this.ctx.createGain();
    this.tapGain1.gain.value = 0;
    this.tapGain2.gain.value = 0;

    // Chemin dry (bypass exact à 0 demi-ton)
    this.source.connect(this.dryGain);
    this.dryGain.connect(this.masterGain);

    // Chemin wet (2 taps déphasés de 180°)
    this.source.connect(this.delay1);
    this.source.connect(this.delay2);
    this.delay1.connect(this.tapGain1);
    this.delay2.connect(this.tapGain2);
    this.tapGain1.connect(this.wetGain);
    this.tapGain2.connect(this.wetGain);
    this.wetGain.connect(this.masterGain);

    this.masterGain.connect(this.ctx.destination);
  }

  resume(): void {
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setVolume(volume: number): void {
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), now, 0.015);
  }

  setSemitones(semitones: number): void {
    const clamped = Math.max(-12, Math.min(12, Math.round(semitones)));
    if (clamped === this.currentSemitones) return;
    this.currentSemitones = clamped;

    const now = this.ctx.currentTime;
    this.stopModulator();

    if (clamped === 0) {
      this.dryGain.gain.setTargetAtTime(1, now, 0.02);
      this.wetGain.gain.setTargetAtTime(0, now, 0.02);
      this.delay1.delayTime.setValueAtTime(0, now);
      this.delay2.delayTime.setValueAtTime(0, now);
      return;
    }

    const ratio = Math.pow(2, clamped / 12);
    const pitchUp = ratio > 1;
    const modFreq = Math.abs(ratio - 1) / this.windowSec;
    const cycleSamples = Math.max(256, Math.round(this.ctx.sampleRate / modFreq));

    // Buffer 4 canaux : [delay1, delay2, gain1, gain2] synchronisés à l'échantillon près
    const buffer = this.ctx.createBuffer(4, cycleSamples, this.ctx.sampleRate);
    const d1 = buffer.getChannelData(0);
    const d2 = buffer.getChannelData(1);
    const g1 = buffer.getChannelData(2);
    const g2 = buffer.getChannelData(3);

    for (let i = 0; i < cycleSamples; i++) {
      const p1 = i / cycleSamples;
      const p2 = (p1 + 0.5) % 1;

      // dd/dt = 1 - ratio : rampe descendante si pitchUp, ascendante si pitchDown
      d1[i] = (pitchUp ? 1 - p1 : p1) * this.windowSec;
      d2[i] = (pitchUp ? 1 - p2 : p2) * this.windowSec;

      // Crossfade sin²(πp) : vaut exactement 0 au rebouclage (p=0/1), somme g1+g2 = 1 constante
      const s1 = Math.sin(Math.PI * p1);
      const s2 = Math.sin(Math.PI * p2);
      g1[i] = s1 * s1;
      g2[i] = s2 * s2;
    }

    const mod = this.ctx.createBufferSource();
    mod.buffer = buffer;
    mod.loop = true;

    const splitter = this.ctx.createChannelSplitter(4);
    mod.connect(splitter);

    this.delay1.delayTime.setValueAtTime(0, now);
    this.delay2.delayTime.setValueAtTime(0, now);
    this.tapGain1.gain.setValueAtTime(0, now);
    this.tapGain2.gain.setValueAtTime(0, now);

    splitter.connect(this.delay1.delayTime, 0);
    splitter.connect(this.delay2.delayTime, 1);
    splitter.connect(this.tapGain1.gain, 2);
    splitter.connect(this.tapGain2.gain, 3);

    mod.start(now);
    this.modSource = mod;
    this.modSplitter = splitter;

    this.dryGain.gain.setTargetAtTime(0, now, 0.025);
    this.wetGain.gain.setTargetAtTime(1, now, 0.025);
  }

  private stopModulator(): void {
    if (this.modSource) {
      try {
        this.modSource.stop();
        this.modSource.disconnect();
      } catch {
        // ignore
      }
      this.modSource = null;
    }
    if (this.modSplitter) {
      try {
        this.modSplitter.disconnect();
      } catch {
        // ignore
      }
      this.modSplitter = null;
    }
  }

  dispose(): void {
    this.stopModulator();
    try {
      this.source.disconnect();
      this.masterGain.disconnect();
    } catch {
      // ignore
    }
    void this.ctx.close().catch(() => {});
  }
}
