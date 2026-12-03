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
  isLeftHand: boolean;
  color: string;
  tooltip: string;
}

interface PianoVoicingCard {
  voicing: PianoVoicing;
  index: number;
  svgWidth: number;
  whiteKeys: MiniKey[];
  blackKeys: MiniKey[];
  handBreakdown: { lh: string; rh: string } | null;
  noteNames: string;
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
  readonly chordBass = input<NoteIdentity | null>(null);
  readonly lang = input<NotationLang>('FR');
  readonly displayMode = input<DisplayMode>('NOTES');
  readonly voiceLeading = input<boolean>(false);
  readonly expanded = input<boolean>(false);

  readonly expandedChange = output<boolean>();
  readonly voicingSelected = output<PianoVoicing | null>();
  private lastEmittedVoicing: PianoVoicing | null = null;

  readonly voicings = computed<PianoVoicing[]>(() =>
    this.theory.generatePianoVoicings(this.chordRoot(), this.chordId(), this.i18n.lang(), this.chordBass())
  );

  readonly inversionOptions = computed<{ idx: number; labelKey: string; bassNote: NoteIdentity }[]>(() => {
    const chordNotes = this.theory.getChordNotes(this.chordRoot(), this.chordId());
    const seen = new Set<number>();
    const unique: NoteIdentity[] = [];
    for (const n of chordNotes) {
      if (!seen.has(n.pitchClass)) {
        seen.add(n.pitchClass);
        unique.push(n);
      }
      if (unique.length === 4) break;
    }
    const keys = ['diagram.invRoot', 'diagram.inv1', 'diagram.inv2', 'diagram.inv3'];
    return unique.map((bassNote, idx) => ({ idx, labelKey: keys[idx], bassNote }));
  });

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

  readonly activeInversionIdx = computed<number>(() => {
    const v = this.currentVoicing();
    if (!v || v.kind !== 'inversion') return -1;
    return v.inversionIndex ?? -1;
  });

  readonly displayBass = computed<NoteIdentity | null>(() => {
    if (this.chordBass()) return this.chordBass();
    const inv = this.activeInversionIdx();
    if (inv > 0) {
      return this.inversionOptions()[inv]?.bassNote ?? null;
    }
    return null;
  });

  readonly voicingCards = computed<PianoVoicingCard[]>(() => {
    const list = this.voicings();
    const chordRoot = this.chordRoot();
    const chordId = this.chordId();
    const chordBass = this.chordBass();
    const lang = this.lang();
    const mode = this.displayMode();

    const roleColors: Record<string, string> = {
      root: '#dc322f',
      third: '#2aa198',
      fifth: '#b58900',
      seventh: '#6c71c4',
      extension: '#d33682',
      scale: '#268bd2'
    };

    const descCache = new Map<number, { noteLabel: string; intervalLabel: string; color: string }>();
    const describePc = (pcRaw: number) => {
      const pc = ((pcRaw % 12) + 12) % 12;
      let cached = descCache.get(pc);
      if (!cached) {
        const desc = this.theory.describeVoicingPitchClass(chordRoot, chordId, chordBass, pc);
        cached = {
          noteLabel: this.theory.formatNote(desc.note, lang),
          intervalLabel: this.theory.formatInterval(desc.intervalLabel),
          color: roleColors[desc.role] || '#d33682'
        };
        descCache.set(pc, cached);
      }
      return cached;
    };

    const formatMidi = (midi: number) => {
      const d = describePc(midi);
      return mode === 'INTERVALS' ? d.intervalLabel : d.noteLabel;
    };

    return list.map((voicing, index) => {
      const notes = voicing.midiNotes;
      const minNote = notes.length ? Math.min(...notes) : 48;
      const maxNote = notes.length ? Math.max(...notes) : 71;
      const startOctaveC = Math.floor(minNote / 12) * 12;
      const octaveCount = Math.max(2, Math.ceil((maxNote - startOctaveC + 1) / 12));
      const endMidi = startOctaveC + octaveCount * 12 - 1;
      const svgWidth = octaveCount * 7 * 14;

      const activeSet = new Set(notes);
      const lhSet = new Set(voicing.leftHandNotes ?? []);
      const whiteKeys: MiniKey[] = [];
      const blackKeys: MiniKey[] = [];
      const wW = 14;
      const bW = 9;
      let whiteIdx = 0;

      for (let midi = startOctaveC; midi <= endMidi; midi++) {
        const pc = ((midi % 12) + 12) % 12;
        const isBlack = BLACK_PCS.has(pc);
        const x = isBlack ? whiteIdx * wW - bW / 2 : whiteIdx * wW;
        if (!isBlack) whiteIdx++;

        const active = activeSet.has(midi);
        const isLeftHand = active && lhSet.has(midi);
        const octave = Math.floor(midi / 12) - 1;
        const info = active ? describePc(pc) : null;
        const tooltip = info ? `${info.noteLabel}${octave} (${info.intervalLabel})` : '';
        const keyObj: MiniKey = {
          midi,
          isBlack,
          x,
          width: isBlack ? bW : wW,
          height: isBlack ? 54 : 88,
          active,
          isLeftHand,
          color: info ? info.color : '#268bd2',
          tooltip
        };
        if (isBlack) blackKeys.push(keyObj);
        else whiteKeys.push(keyObj);
      }

      let handBreakdown: { lh: string; rh: string } | null = null;
      if (voicing.leftHandNotes && voicing.leftHandNotes.length > 0) {
        const lhNotes = notes.filter(m => lhSet.has(m));
        const rhNotes = notes.filter(m => !lhSet.has(m));
        handBreakdown = {
          lh: lhNotes.map(formatMidi).join(' · '),
          rh: rhNotes.map(formatMidi).join(' · ')
        };
      }

      return {
        voicing,
        index,
        svgWidth,
        whiteKeys,
        blackKeys,
        handBreakdown,
        noteNames: notes.map(formatMidi).join(' · ')
      };
    });
  });

  readonly currentCard = computed<PianoVoicingCard | null>(() =>
    this.voicingCards()[this.selectedIndex()] ?? null
  );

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

  toggleExpanded(): void {
    this.expandedChange.emit(!this.expanded());
  }

  onInversionSelect(event: Event): void {
    const val = Number((event.target as HTMLSelectElement).value);
    if (val >= 0) this.selectInversion(val);
  }

  selectInversion(invIdx: number): void {
    const list = this.voicings();
    if (list.length === 0) return;
    const exactIdx = list.findIndex(v => v.kind === 'inversion' && v.inversionIndex === invIdx);
    if (exactIdx >= 0) {
      this.selectedIndex.set(exactIdx);
      return;
    }
    const opt = this.inversionOptions()[invIdx];
    if (!opt) return;
    const found = list.findIndex(v => v.midiNotes.length > 0 && ((Math.min(...v.midiNotes) % 12) + 12) % 12 === opt.bassNote.pitchClass);
    if (found >= 0) this.selectedIndex.set(found);
  }

  selectAndPlayVoicing(index: number): void {
    const list = this.voicings();
    if (index < 0 || index >= list.length) return;
    this.selectedIndex.set(index);
    this.audio.playChordStrum(list[index].midiNotes, 0.02, 1.8, 'piano');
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
