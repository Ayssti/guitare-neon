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

  // Clavier 3 octaves : Do3 (48) à Do6 (84) -> 22 touches blanches
  readonly whiteKeyWidth = 44;
  readonly whiteKeyHeight = 186;
  readonly blackKeyWidth = 28;
  readonly blackKeyHeight = 116;
  readonly svgWidth = 22 * 44;
  readonly svgHeight = 196;

  private readonly allKeys = computed<PianoKeyView[]>(() => {
    const chordDef = this.theory.getChordById(this.activeChordId());
    const chordNotes = this.theory.getChordNotes(this.activeChordRoot(), this.activeChordId());
    const scaleDef = this.theory.getScaleById(this.scaleId());
    const scaleNotes = this.theory.getScaleNotes(this.keyRoot(), this.scaleId());
    const voicingSet = new Set(this.activeVoicing()?.midiNotes ?? []);
    const reverseActive = this.reverseMode();
    const reverseSet = new Set(this.selectedMidiNotes());
    const showScale = this.showScaleOverlay();
    const voicingOnly = this.highlightVoicingOnly();
    const lang = this.lang();
    const mode = this.displayMode();

    const keys: PianoKeyView[] = [];
    let whiteIdx = 0;

    for (let midi = 48; midi <= 84; midi++) {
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

      const visible = voicingOnly
        ? inVoicing
        : inChord || (showScale && inScale);

      let role: HarmonicRole = 'none';
      let label = '';
      if (inChord) {
        const intervalLbl = chordDef.intervalLabels[chordIdx];
        role = this.theory.getHarmonicRole(intervalLbl);
        label = mode === 'INTERVALS'
          ? this.theory.formatInterval(intervalLbl)
          : this.theory.formatNote(chordNotes[chordIdx], lang);
      } else if (inScale) {
        role = 'scale';
        label = mode === 'INTERVALS'
          ? this.theory.formatInterval(scaleDef.intervalLabels[scaleIdx])
          : this.theory.formatNote(scaleNotes[scaleIdx], lang);
      }

      const isGuideTone = inChord && (role === 'third' || role === 'seventh');
      const preview = this.previewTargets();
      const isPreviewTarget = preview.targetPcs.has(pc);
      const isPreviewRoot = preview.rootPc === pc;

      keys.push({
        midi,
        isBlack,
        x,
        width: isBlack ? this.blackKeyWidth : this.whiteKeyWidth,
        height: isBlack ? this.blackKeyHeight : this.whiteKeyHeight,
        visible,
        inChord,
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
