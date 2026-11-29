import { Component, computed, effect, inject, input, linkedSignal, output } from '@angular/core';
import {
  DisplayMode,
  NotationLang,
  NoteIdentity,
  PianoVoicing
} from '../../models/music.models';
import { MusicTheoryService } from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { I18nService } from '../../services/i18n.service';

interface MiniKey {
  midi: number;
  isBlack: boolean;
  x: number;
  width: number;
  height: number;
  active: boolean;
  color: string;
}

const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

@Component({
  selector: 'app-piano-chord-panel',
  templateUrl: './piano-chord-panel.component.html',
  styleUrl: './piano-chord-panel.component.scss'
})
export class PianoChordPanelComponent {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  private readonly audio = inject(AudioEngineService);

  readonly chordRoot = input.required<NoteIdentity>();
  readonly chordId = input<string>('maj7');
  readonly lang = input<NotationLang>('FR');
  readonly displayMode = input<DisplayMode>('NOTES');
  readonly voiceLeading = input<boolean>(false);

  readonly voicingSelected = output<PianoVoicing | null>();
  private lastEmittedVoicing: PianoVoicing | null = null;

  readonly voicings = computed<PianoVoicing[]>(() =>
    this.theory.generatePianoVoicings(this.chordRoot(), this.chordId(), this.i18n.lang())
  );

  readonly selectedIndex = linkedSignal<PianoVoicing[], number>({
    source: this.voicings,
    computation: (list) => {
      if (!this.voiceLeading() || !this.lastEmittedVoicing || list.length <= 1) {
        return 0;
      }
      return this.findClosestPianoVoicingIndex(list, this.lastEmittedVoicing);
    }
  });

  readonly currentVoicing = computed<PianoVoicing | null>(() =>
    this.voicings()[this.selectedIndex()] ?? null
  );

  // Mini clavier 2 octaves dynamique centré autour du voicing
  readonly miniRange = computed<{ startMidi: number; endMidi: number }>(() => {
    const v = this.currentVoicing();
    if (!v || v.midiNotes.length === 0) return { startMidi: 48, endMidi: 71 };
    const minNote = Math.min(...v.midiNotes);
    const startOctaveC = Math.floor(minNote / 12) * 12;
    return { startMidi: startOctaveC, endMidi: startOctaveC + 23 };
  });

  readonly miniKeys = computed<MiniKey[]>(() => {
    const { startMidi, endMidi } = this.miniRange();
    const activeSet = new Set(this.currentVoicing()?.midiNotes ?? []);
    const chordDef = this.theory.getChordById(this.chordId());
    const chordNotes = this.theory.getChordNotes(this.chordRoot(), this.chordId());

    const roleColors: Record<string, string> = {
      root: '#dc322f',
      third: '#2aa198',
      fifth: '#b58900',
      seventh: '#6c71c4',
      extension: '#d33682',
      scale: '#268bd2'
    };

    const keys: MiniKey[] = [];
    const wW = 14;
    const bW = 9;
    let whiteIdx = 0;

    for (let midi = startMidi; midi <= endMidi; midi++) {
      const pc = midi % 12;
      const isBlack = BLACK_PCS.has(pc);
      const x = isBlack ? whiteIdx * wW - bW / 2 : whiteIdx * wW;
      if (!isBlack) whiteIdx++;

      const active = activeSet.has(midi);
      const matchIdx = chordNotes.findIndex(n => n.pitchClass === pc);
      const role = matchIdx >= 0 ? this.theory.getHarmonicRole(chordDef.intervalLabels[matchIdx]) : 'scale';

      keys.push({
        midi,
        isBlack,
        x,
        width: isBlack ? bW : wW,
        height: isBlack ? 54 : 88,
        active,
        color: roleColors[role] || '#2aa198'
      });
    }
    return keys;
  });

  readonly miniWhiteKeys = computed(() => this.miniKeys().filter(k => !k.isBlack));
  readonly miniBlackKeys = computed(() => this.miniKeys().filter(k => k.isBlack));

  readonly voicingNoteNames = computed<string>(() => {
    const v = this.currentVoicing();
    if (!v) return '';
    const chordNotes = this.theory.getChordNotes(this.chordRoot(), this.chordId());
    return v.midiNotes
      .map(midi => {
        const pc = midi % 12;
        const found = chordNotes.find(n => n.pitchClass === pc);
        return found
          ? this.theory.formatNote(found, this.lang())
          : this.theory.formatPitchClassFallback(pc, this.lang());
      })
      .join(' · ');
  });

  constructor() {
    effect(() => {
      const v = this.currentVoicing();
      if (v) {
        this.lastEmittedVoicing = v;
      }
      this.voicingSelected.emit(v);
    });
  }

  private findClosestPianoVoicingIndex(candidates: PianoVoicing[], prev: PianoVoicing): number {
    if (prev.midiNotes.length === 0) return 0;
    const prevAvg = prev.midiNotes.reduce((a, b) => a + b, 0) / prev.midiNotes.length;
    let bestIdx = 0;
    let bestCost = Number.POSITIVE_INFINITY;

    candidates.forEach((cand, idx) => {
      if (cand.midiNotes.length === 0) return;
      const candAvg = cand.midiNotes.reduce((a, b) => a + b, 0) / cand.midiNotes.length;
      // Somme des déplacements minimums de chaque voix vers la note la plus proche
      let voiceMove = 0;
      for (const n of cand.midiNotes) {
        let minD = 99;
        for (const p of prev.midiNotes) {
          const d = Math.abs(n - p);
          if (d < minD) minD = d;
        }
        voiceMove += minD;
      }
      const cost = Math.abs(candAvg - prevAvg) * 1.8 + (voiceMove / cand.midiNotes.length) * 1.4;
      if (cost < bestCost) {
        bestCost = cost;
        bestIdx = idx;
      }
    });

    return bestIdx;
  }

  prevVoicing(): void {
    const len = this.voicings().length;
    if (len === 0) return;
    this.selectedIndex.set((this.selectedIndex() - 1 + len) % len);
  }

  nextVoicing(): void {
    const len = this.voicings().length;
    if (len === 0) return;
    this.selectedIndex.set((this.selectedIndex() + 1) % len);
  }

  playCurrentVoicing(): void {
    const v = this.currentVoicing();
    if (!v) return;
    this.audio.playChordStrum(v.midiNotes, 0.02, 1.8, 'piano');
  }
}
