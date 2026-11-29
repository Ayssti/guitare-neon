import { Component, computed, inject, input, output } from '@angular/core';
import { NotationLang, NoteIdentity } from '../../models/music.models';
import { KeyHarmonyInfo, MusicTheoryService } from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { I18nService } from '../../services/i18n.service';

interface WheelSlice {
  index: number;
  majorRoot: NoteIdentity;
  minorRoot: NoteIdentity;
  outerPath: string;
  innerPath: string;
  outerLabelX: number;
  outerLabelY: number;
  innerLabelX: number;
  innerLabelY: number;
}

@Component({
  selector: 'app-circle-of-fifths',
  templateUrl: './circle-of-fifths.component.html',
  styleUrl: './circle-of-fifths.component.scss'
})
export class CircleOfFifthsComponent {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  private readonly audio = inject(AudioEngineService);

  readonly keyRoot = input.required<NoteIdentity>();
  readonly scaleId = input<string>('major');
  readonly lang = input<NotationLang>('FR');

  readonly keySelect = output<{ root: NoteIdentity; scaleId: string }>();
  readonly chordSelect = output<{ root: NoteIdentity; chordId: string }>();

  readonly isMinorMode = computed<boolean>(() =>
    ['natural_minor', 'harmonic_minor', 'melodic_minor', 'dorian', 'phrygian', 'locrian', 'pentatonic_minor', 'blues'].includes(this.scaleId())
  );

  readonly activeSliceIndex = computed<number>(() => {
    const list = this.isMinorMode() ? this.theory.circleMinor : this.theory.circleMajor;
    const idx = list.findIndex(r => r.pitchClass === this.keyRoot().pitchClass);
    return idx >= 0 ? idx : 0;
  });

  readonly harmonyInfo = computed<KeyHarmonyInfo>(() =>
    this.theory.getKeyHarmonyInfo(this.keyRoot(), this.isMinorMode(), this.lang())
  );

  readonly slices: WheelSlice[] = this.buildWheelSlices();

  private buildWheelSlices(): WheelSlice[] {
    const cx = 150;
    const cy = 150;
    const rOuter = 140;
    const rMid = 96;
    const rInner = 54;
    const step = (2 * Math.PI) / 12;

    const arcSlice = (r1: number, r2: number, a0: number, a1: number): string => {
      const x1 = cx + r2 * Math.cos(a0);
      const y1 = cy + r2 * Math.sin(a0);
      const x2 = cx + r2 * Math.cos(a1);
      const y2 = cy + r2 * Math.sin(a1);
      const x3 = cx + r1 * Math.cos(a1);
      const y3 = cy + r1 * Math.sin(a1);
      const x4 = cx + r1 * Math.cos(a0);
      const y4 = cy + r1 * Math.sin(a0);
      return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r2} ${r2} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${r1} ${r1} 0 0 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`;
    };

    return Array.from({ length: 12 }, (_, i) => {
      // Index 0 (C / Am) en haut (12h = -π/2)
      const centerAngle = -Math.PI / 2 + i * step;
      const a0 = centerAngle - step / 2;
      const a1 = centerAngle + step / 2;
      const rOuterLbl = (rOuter + rMid) / 2;
      const rInnerLbl = (rMid + rInner) / 2;

      return {
        index: i,
        majorRoot: this.theory.circleMajor[i],
        minorRoot: this.theory.circleMinor[i],
        outerPath: arcSlice(rMid, rOuter, a0, a1),
        innerPath: arcSlice(rInner, rMid, a0, a1),
        outerLabelX: cx + rOuterLbl * Math.cos(centerAngle),
        outerLabelY: cy + rOuterLbl * Math.sin(centerAngle) + 4,
        innerLabelX: cx + rInnerLbl * Math.cos(centerAngle),
        innerLabelY: cy + rInnerLbl * Math.sin(centerAngle) + 3.5
      };
    });
  }

  isNeighborSlice(index: number): boolean {
    const active = this.activeSliceIndex();
    return index === (active + 11) % 12 || index === (active + 1) % 12;
  }

  selectMajor(root: NoteIdentity): void {
    this.keySelect.emit({ root, scaleId: 'major' });
  }

  selectMinor(root: NoteIdentity): void {
    this.keySelect.emit({ root, scaleId: 'natural_minor' });
  }

  previewChord(root: NoteIdentity, chordId: string): void {
    this.chordSelect.emit({ root, chordId });
    const def = this.theory.getChordById(chordId);
    const baseMidi = 48 + root.pitchClass;
    const notes = def.intervals.map((iv, idx) => baseMidi + iv + (idx > 0 && iv < 3 ? 12 : 0));
    this.audio.playChordStrum(notes, 0.04, 1.5);
  }
}
