import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  ChordVoicing,
  DisplayMode,
  HarmonicRole,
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
  readonly displayStrings = [5, 4, 3, 2, 1, 0];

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

  getCell(stringIdx: number, fret: number): CellDisplay {
    const midi = this.tuning().midiNotes[stringIdx] + fret;
    const pc = midi % 12;

    if (this.reverseMode()) {
      const isSelected = this.selectedFrets()[stringIdx] === fret;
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
        label: isSelected ? this.theory.formatPitchClassFallback(pc, this.lang()) : '',
        role: isSelected ? 'third' : 'none'
      };
    }

    const chordDef = this.theory.getChordById(this.activeChordId());
    const chordNotes = this.theory.getChordNotes(this.activeChordRoot(), this.activeChordId());
    const chordIdx = chordNotes.findIndex(n => n.pitchClass === pc);

    const scaleDef = this.theory.getScaleById(this.scaleId());
    const scaleNotes = this.theory.getScaleNotes(this.keyRoot(), this.scaleId());
    const scaleIdx = scaleNotes.findIndex(n => n.pitchClass === pc);

    const inChord = chordIdx >= 0;
    const inScale = scaleIdx >= 0;
    const voicing = this.activeVoicing();
    const inVoicing = voicing ? voicing.frets[stringIdx] === fret : false;

    const inZone = this.isFretInZone(fret);
    let visible = false;
    if (this.highlightVoicingOnly()) {
      visible = inVoicing;
    } else if (inZone) {
      visible = inChord || (this.showScaleOverlay() && inScale);
    }

    let role: HarmonicRole = 'none';
    let label = '';

    if (inChord) {
      const intervalLbl = chordDef.intervalLabels[chordIdx];
      role = this.theory.getHarmonicRole(intervalLbl);
      label = this.displayMode() === 'INTERVALS'
        ? this.theory.formatInterval(intervalLbl)
        : this.theory.formatNote(chordNotes[chordIdx], this.lang());
    } else if (inScale) {
      role = 'scale';
      label = this.displayMode() === 'INTERVALS'
        ? this.theory.formatInterval(scaleDef.intervalLabels[scaleIdx])
        : this.theory.formatNote(scaleNotes[scaleIdx], this.lang());
    }

    const isGuideTone = inChord && (role === 'third' || role === 'seventh');
    const preview = this.previewTargets();
    const isPreviewTarget = inZone && preview.targetPcs.has(pc);
    const isPreviewRoot = inZone && preview.rootPc === pc;

    return {
      midi,
      visible,
      inChord,
      inScale,
      inVoicing,
      isReverseSelected: false,
      isGuideTone,
      isPreviewTarget,
      isPreviewRoot,
      label,
      role
    };
  }

  getOpenStringLabel(stringIdx: number): string {
    const pc = this.tuning().midiNotes[stringIdx] % 12;
    return this.theory.formatPitchClassFallback(pc, this.lang(), this.tuning().id === 'eb_standard');
  }

  playFret(stringIdx: number, fret: number): void {
    const midi = this.tuning().midiNotes[stringIdx] + fret;
    this.audio.playNote(midi, 1.35, 0, 0.22, 'guitar');
    if (this.reverseMode()) {
      this.fretPick.emit({ stringIdx, fret, midi });
    }
  }
}
