import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  DisplayMode,
  HarmonicRole,
  NotationLang,
  NoteIdentity,
  PianoVoicing
} from '../../models/music.models';
import { MusicTheoryService } from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { I18nService } from '../../services/i18n.service';

interface PianoKeyView {
  midi: number;
  isBlack: boolean;
  x: number;
  width: number;
  height: number;
  visible: boolean;
  inChord: boolean;
  inVoicing: boolean;
  isReverseSelected: boolean;
  isGuideTone: boolean;
  isPreviewTarget: boolean;
  isPreviewRoot: boolean;
  role: HarmonicRole;
  label: string;
  octaveMark: string;
}

const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

@Component({
  selector: 'app-piano-keyboard',
  templateUrl: './piano-keyboard.component.html',
  styleUrl: './piano-keyboard.component.scss'
})
export class PianoKeyboardComponent {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  private readonly audio = inject(AudioEngineService);

  readonly lang = input<NotationLang>('FR');
  readonly displayMode = input<DisplayMode>('NOTES');
  readonly keyRoot = input.required<NoteIdentity>();
  readonly scaleId = input<string>('major');
  readonly activeChordRoot = input.required<NoteIdentity>();
  readonly activeChordId = input<string>('maj7');
  readonly activeChordBass = input<NoteIdentity | null>(null);
  readonly activeVoicing = input<PianoVoicing | null>(null);

  readonly reverseMode = input<boolean>(false);
  readonly selectedMidiNotes = input<number[]>([]);
  readonly highlightGuideTones = input<boolean>(false);
  readonly previewChord = input<{ root: NoteIdentity; chordId: string } | null>(null);
  readonly keyPick = output<number>();

  readonly showScaleOverlay = signal<boolean>(true);
  readonly highlightVoicingOnly = signal<boolean>(false);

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

  // Clavier 4 octaves : Do2 (36) à Do6 (84) -> 29 touches blanches (couvre toutes les basses slash, open voicings et Drop 2)
  readonly whiteKeyWidth = 40;
  readonly whiteKeyHeight = 190;
  readonly blackKeyWidth = 28;
  readonly blackKeyHeight = 118;
  readonly svgWidth = 29 * 40;
  readonly svgHeight = 200;

  private readonly allKeys = computed<PianoKeyView[]>(() => {
    const chordRoot = this.activeChordRoot();
    const chordId = this.activeChordId();
    const chordBass = this.activeChordBass();
    const chordDef = this.theory.getChordById(chordId);
    const chordNotes = this.theory.getChordNotes(chordRoot, chordId);
    const scaleDef = this.theory.getScaleById(this.scaleId());
    const scaleNotes = this.theory.getScaleNotes(this.keyRoot(), this.scaleId());
    const sameRoot = chordRoot.pitchClass === this.keyRoot().pitchClass;
    const voicingSet = new Set(this.activeVoicing()?.midiNotes ?? []);
    const reverseActive = this.reverseMode();
    const reverseSet = new Set(this.selectedMidiNotes());
    const showScale = this.showScaleOverlay();
    const voicingOnly = this.highlightVoicingOnly();
    const lang = this.lang();
    const mode = this.displayMode();
    const preview = this.previewTargets();

    const keys: PianoKeyView[] = [];
    let whiteIdx = 0;

    for (let midi = 36; midi <= 84; midi++) {
      const pc = midi % 12;
      const isBlack = BLACK_PCS.has(pc);
      const x = isBlack
        ? whiteIdx * this.whiteKeyWidth - this.blackKeyWidth / 2
        : whiteIdx * this.whiteKeyWidth;
      if (!isBlack) whiteIdx++;

      const octave = Math.floor(midi / 12) - 1;
      const octaveMark = pc === 0 ? (lang === 'FR' ? `Do${octave}` : `C${octave}`) : '';

      if (reverseActive) {
        const picked = reverseSet.has(midi);
        keys.push({
          midi,
          isBlack,
          x,
          width: isBlack ? this.blackKeyWidth : this.whiteKeyWidth,
          height: isBlack ? this.blackKeyHeight : this.whiteKeyHeight,
          visible: picked,
          inChord: picked,
          inVoicing: picked,
          isReverseSelected: picked,
          isGuideTone: false,
          isPreviewTarget: false,
          isPreviewRoot: false,
          role: picked ? 'fifth' : 'none',
          label: picked ? this.theory.formatPitchClassFallback(pc, lang) : '',
          octaveMark
        });
        continue;
      }

      const chordIdx = chordNotes.findIndex(n => n.pitchClass === pc);
      const scaleIdx = scaleNotes.findIndex(n => n.pitchClass === pc);
      const inChord = chordIdx >= 0;
      const inScale = scaleIdx >= 0;
      const inVoicing = voicingSet.has(midi);
      const isNonChordSlashBass = !inChord && !!(chordBass && chordBass.pitchClass === pc && chordBass.pitchClass !== chordRoot.pitchClass);
      const isVoicingExtension = inVoicing && !inChord;

      const visible = voicingOnly
        ? inVoicing
        : inChord || inVoicing || isNonChordSlashBass || (showScale && inScale);

      let role: HarmonicRole = 'none';
      let label = '';
      if (inChord) {
        const intervalLbl = chordDef.intervalLabels[chordIdx];
        role = this.theory.getHarmonicRole(intervalLbl);
        label = mode === 'INTERVALS'
          ? this.theory.formatInterval(intervalLbl)
          : this.theory.formatNote(chordNotes[chordIdx], lang);
      } else if (isVoicingExtension || isNonChordSlashBass) {
        const desc = this.theory.describeVoicingPitchClass(chordRoot, chordId, chordBass, pc);
        role = desc.role;
        label = mode === 'INTERVALS'
          ? this.theory.formatInterval(desc.intervalLabel)
          : this.theory.formatNote(desc.note, lang);
      } else if (inScale) {
        role = 'scale';
        const scaleIntervalLbl = sameRoot
          ? scaleDef.intervalLabels[scaleIdx]
          : this.theory.getIntervalLabelBetween(chordRoot, scaleNotes[scaleIdx]);
        label = mode === 'INTERVALS'
          ? this.theory.formatInterval(scaleIntervalLbl)
          : this.theory.formatNote(scaleNotes[scaleIdx], lang);
      }

      const isEmphasized = inChord || isVoicingExtension || isNonChordSlashBass;
      const isGuideTone = inChord && (role === 'third' || role === 'seventh');
      const isPreviewTarget = preview.targetPcs.has(pc);
      const isPreviewRoot = preview.rootPc === pc;

      keys.push({
        midi,
        isBlack,
        x,
        width: isBlack ? this.blackKeyWidth : this.whiteKeyWidth,
        height: isBlack ? this.blackKeyHeight : this.whiteKeyHeight,
        visible,
        inChord: isEmphasized,
        inVoicing,
        isReverseSelected: false,
        isGuideTone,
        isPreviewTarget,
        isPreviewRoot,
        role,
        label,
        octaveMark
      });
    }

    return keys;
  });

  readonly whiteKeys = computed(() => this.allKeys().filter(k => !k.isBlack));
  readonly blackKeys = computed(() => this.allKeys().filter(k => k.isBlack));

  getKeyFontSize(key: PianoKeyView): number {
    const len = key.label.length;
    if (key.isBlack) {
      if (len >= 4) return key.inChord ? 8.4 : 7.6;
      if (len === 3) return key.inChord ? 9.6 : 8.6;
      return key.inChord ? 11.2 : 9.8;
    }
    if (len >= 4) return key.inChord ? 9.8 : 8.8;
    if (len === 3) return key.inChord ? 11.2 : 10;
    return key.inChord ? 13.2 : 11.4;
  }

  getRoleColor(role: HarmonicRole): string {
    const map: Record<HarmonicRole, string> = {
      root: '#dc322f',
      third: '#2aa198',
      fifth: '#b58900',
      seventh: '#6c71c4',
      extension: '#d33682',
      scale: '#268bd2',
      none: 'transparent'
    };
    return map[role];
  }

  playKey(midi: number): void {
    this.audio.playNote(midi, 1.5, 0, 0.22, 'piano');
    if (this.reverseMode()) {
      this.keyPick.emit(midi);
    }
  }
}
