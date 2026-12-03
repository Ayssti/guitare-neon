import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  ChordVoicing,
  DisplayMode,
  HarmonicRole,
  InstrumentMode,
  NotationLang,
  NoteIdentity,
  TuningDefinition
} from '../../models/music.models';
import { MusicTheoryService } from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { I18nService } from '../../services/i18n.service';

interface CellDisplay {
  midi: number;
  visible: boolean;
  inChord: boolean;
  inScale: boolean;
  inVoicing: boolean;
  isReverseSelected: boolean;
  isGuideTone: boolean;
  isPreviewTarget: boolean;
  isPreviewRoot: boolean;
  label: string;
  role: HarmonicRole;
}

type FretRange = 'all' | '0-5' | '5-10' | '9-14' | '12-18';

@Component({
  selector: 'app-fretboard',
  templateUrl: './fretboard.component.html',
  styleUrl: './fretboard.component.scss'
})
export class FretboardComponent {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  private readonly audio = inject(AudioEngineService);

  readonly tuning = input.required<TuningDefinition>();
  readonly instrumentMode = input<InstrumentMode>('guitar');
  readonly lang = input<NotationLang>('FR');
  readonly displayMode = input<DisplayMode>('NOTES');
  readonly keyRoot = input.required<NoteIdentity>();
  readonly scaleId = input<string>('major');
  readonly activeChordRoot = input.required<NoteIdentity>();
  readonly activeChordId = input<string>('maj7');
  readonly activeVoicing = input<ChordVoicing | null>(null);
  readonly leftHanded = input<boolean>(false);
  readonly previewChord = input<{ root: NoteIdentity; chordId: string } | null>(null);

  readonly reverseMode = input<boolean>(false);
  readonly selectedFrets = input<(number | null)[]>([null, null, null, null, null, null]);
  readonly highlightGuideTones = input<boolean>(false);
  readonly fretPick = output<{ stringIdx: number; fret: number; midi: number }>();

  readonly frets = Array.from({ length: 19 }, (_, i) => i); // 0..18
  readonly displayedFrets = computed<number[]>(() =>
    this.leftHanded() ? [...this.frets].reverse() : this.frets
  );
  readonly fretZones: FretRange[] = ['all', '0-5', '5-10', '9-14', '12-18'];
  readonly singleMarkers = new Set([3, 5, 7, 9, 15, 17]);
  readonly doubleMarkers = new Set([12]);
  readonly stringCount = computed<number>(() => this.tuning().midiNotes.length);
  readonly displayStrings = computed<number[]>(() => {
    const count = this.stringCount();
    return Array.from({ length: count }, (_, i) => count - 1 - i);
  });

  readonly showScaleOverlay = signal<boolean>(true);
  readonly highlightVoicingOnly = signal<boolean>(false);
  readonly fretRange = signal<FretRange>('all');

  readonly previewTargets = computed<{ rootPc: number | null; targetPcs: Set<number>; label: string }>(() => {
    const pv = this.previewChord();
    if (!pv || this.reverseMode()) {
      return { rootPc: null, targetPcs: new Set<number>(), label: '' };
    }
    const gt = this.theory.getGuideTonePitchClasses(pv.root, pv.chordId);
    const set = new Set<number>([pv.root.pitchClass]);
    if (gt.third) set.add(gt.third.pitchClass);
    if (gt.seventh) set.add(gt.seventh.pitchClass);
    return {
      rootPc: pv.root.pitchClass,
      targetPcs: set,
      label: this.theory.formatChordName(pv.root, pv.chordId, this.lang())
    };
  });

  isFretInZone(fret: number): boolean {
    const range = this.fretRange();
    if (range === 'all') return true;
    const [min, max] = range.split('-').map(Number);
    return fret === 0 || (fret >= min && fret <= max);
  }

  /** Grille précalculée [stringIdx][fret] — évite 114 recalculs d'accords/gammes à chaque détection de changement */
  readonly gridCells = computed<CellDisplay[][]>(() => {
    const tuningNotes = this.tuning().midiNotes;
    const isReverse = this.reverseMode();
    const lang = this.lang();
    const mode = this.displayMode();

    if (isReverse) {
      const picked = this.selectedFrets();
      return tuningNotes.map((openMidi, stringIdx) =>
        this.frets.map(fret => {
          const midi = openMidi + fret;
          const pc = midi % 12;
          const isSelected = picked[stringIdx] === fret;
          return {
            midi,
            visible: isSelected,
            inChord: isSelected,
            inScale: false,
            inVoicing: isSelected,
            isReverseSelected: isSelected,
            isGuideTone: false,
            isPreviewTarget: false,
            isPreviewRoot: false,
            label: isSelected ? this.theory.formatPitchClassFallback(pc, lang) : '',
            role: isSelected ? 'third' : 'none'
          };
        })
      );
    }

    const chordDef = this.theory.getChordById(this.activeChordId());
    const chordNotes = this.theory.getChordNotes(this.activeChordRoot(), this.activeChordId());
    const scaleDef = this.theory.getScaleById(this.scaleId());
    const scaleNotes = this.theory.getScaleNotes(this.keyRoot(), this.scaleId());

    // Précalcul O(1) par classe de hauteur (0..11) une seule fois par changement
    const pcInfo: {
      inChord: boolean;
      inScale: boolean;
      role: HarmonicRole;
      label: string;
      isGuideTone: boolean;
    }[] = Array.from({ length: 12 }, () => ({
      inChord: false,
      inScale: false,
      role: 'none' as HarmonicRole,
      label: '',
      isGuideTone: false
    }));

    const chordRoot = this.activeChordRoot();
    const sameRoot = chordRoot.pitchClass === this.keyRoot().pitchClass;

    scaleNotes.forEach((n, idx) => {
      const scaleIntervalLbl = sameRoot
        ? scaleDef.intervalLabels[idx]
        : this.theory.getIntervalLabelBetween(chordRoot, n);
      pcInfo[n.pitchClass] = {
        inChord: false,
        inScale: true,
        role: 'scale',
        label: mode === 'INTERVALS'
          ? this.theory.formatInterval(scaleIntervalLbl)
          : this.theory.formatNote(n, lang),
        isGuideTone: false
      };
    });

    chordNotes.forEach((n, idx) => {
      const prev = pcInfo[n.pitchClass];
      if (prev.inChord) return;
      const intervalLbl = chordDef.intervalLabels[idx];
      const role = this.theory.getHarmonicRole(intervalLbl);
      pcInfo[n.pitchClass] = {
        inChord: true,
        inScale: prev.inScale,
        role,
        label: mode === 'INTERVALS'
          ? this.theory.formatInterval(intervalLbl)
          : this.theory.formatNote(n, lang),
        isGuideTone: role === 'third' || role === 'seventh'
      };
    });

    const voicing = this.activeVoicing();
    const voicingOnly = this.highlightVoicingOnly();
    const showScale = this.showScaleOverlay();
    const preview = this.previewTargets();
    const range = this.fretRange();
    const [zoneMin, zoneMax] = range === 'all' ? [0, 99] : range.split('-').map(Number);

    return tuningNotes.map((openMidi, stringIdx) => {
      const voicedFret = voicing ? voicing.frets[stringIdx] : null;
      return this.frets.map(fret => {
        const midi = openMidi + fret;
        const pc = midi % 12;
        const info = pcInfo[pc];
        const inVoicing = voicedFret === fret;
        const inZone = range === 'all' || fret === 0 || (fret >= zoneMin && fret <= zoneMax);
        const visible = voicingOnly
          ? inVoicing
          : inZone && (info.inChord || (showScale && info.inScale));

        return {
          midi,
          visible,
          inChord: info.inChord,
          inScale: info.inScale,
          inVoicing,
          isReverseSelected: false,
          isGuideTone: info.isGuideTone,
          isPreviewTarget: inZone && preview.targetPcs.has(pc),
          isPreviewRoot: inZone && preview.rootPc === pc,
          label: info.label,
          role: info.role
        };
      });
    });
  });

  getStringWireHeight(stringIdx: number): number {
    const rankFromTop = this.stringCount() - 1 - stringIdx;
    return this.instrumentMode() === 'bass'
      ? 1.9 + rankFromTop * 0.65
      : 1.2 + rankFromTop * 0.4;
  }

  isSingleInlayRow(stringIdx: number): boolean {
    const count = this.stringCount();
    if (count === 4) return stringIdx === 1;
    if (count === 5 || count === 6) return stringIdx === 2;
    return stringIdx === 3;
  }

  isDoubleInlayRow(stringIdx: number): boolean {
    const count = this.stringCount();
    if (count === 4) return stringIdx === 0 || stringIdx === 2;
    if (count === 5 || count === 6) return stringIdx === 1 || stringIdx === 3;
    return stringIdx === 1 || stringIdx === 5;
  }

  getOpenStringLabel(stringIdx: number): string {
    const pc = this.tuning().midiNotes[stringIdx] % 12;
    const flatTunings = new Set(['eb_standard', 'bb_standard_7', 'bass_eb_4']);
    return this.theory.formatPitchClassFallback(pc, this.lang(), flatTunings.has(this.tuning().id));
  }

  playFret(stringIdx: number, fret: number): void {
    const midi = this.tuning().midiNotes[stringIdx] + fret;
    const mode: InstrumentMode = this.instrumentMode() === 'bass' ? 'bass' : 'guitar';
    this.audio.playNote(midi, mode === 'bass' ? 1.55 : 1.35, 0, mode === 'bass' ? 0.28 : 0.22, mode);
    if (this.reverseMode()) {
      this.fretPick.emit({ stringIdx, fret, midi });
    }
  }
}
