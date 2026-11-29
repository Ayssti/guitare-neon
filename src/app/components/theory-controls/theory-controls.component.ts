import { Component, computed, inject, input, output } from '@angular/core';
import {
  ChordDefinition,
  DiatonicChord,
  NotationLang,
  NoteIdentity,
  ScaleDefinition
} from '../../models/music.models';
import { MusicTheoryService } from '../../services/music-theory.service';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-theory-controls',
  templateUrl: './theory-controls.component.html',
  styleUrl: './theory-controls.component.scss'
})
export class TheoryControlsComponent {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);

  readonly lang = input<NotationLang>('FR');
  readonly keyRoot = input.required<NoteIdentity>();
  readonly scaleId = input<string>('major');
  readonly scaleNotes = input<NoteIdentity[]>([]);
  readonly diatonicChords = input<DiatonicChord[]>([]);
  readonly useSeventhChords = input<boolean>(true);

  readonly activeChordRoot = input.required<NoteIdentity>();
  readonly activeChordId = input<string>('maj7');
  readonly activeChordNotes = input<NoteIdentity[]>([]);

  readonly keyRootChange = output<NoteIdentity>();
  readonly scaleIdChange = output<string>();
  readonly seventhToggleChange = output<boolean>();
  readonly chordSelect = output<{ root: NoteIdentity; chordId: string }>();
  readonly playScale = output<void>();
  readonly playChord = output<void>();

  readonly currentScale = computed<ScaleDefinition>(() =>
    this.theory.getScaleById(this.scaleId())
  );

  readonly currentChord = computed<ChordDefinition>(() =>
    this.theory.getChordById(this.activeChordId())
  );

  readonly activeChordRoman = computed<string>(() =>
    this.theory.getRomanDegree(this.activeChordRoot(), this.activeChordId(), this.keyRoot(), this.scaleId())
  );

  onKeyRootSelect(event: Event): void {
    const idx = Number((event.target as HTMLSelectElement).value);
    this.keyRootChange.emit(this.theory.roots[idx]);
  }

  onScaleSelect(event: Event): void {
    this.scaleIdChange.emit((event.target as HTMLSelectElement).value);
  }

  onChordRootSelect(event: Event): void {
    const idx = Number((event.target as HTMLSelectElement).value);
    this.chordSelect.emit({ root: this.theory.roots[idx], chordId: this.activeChordId() });
  }

  onChordQualitySelect(event: Event): void {
    const chordId = (event.target as HTMLSelectElement).value;
    this.chordSelect.emit({ root: this.activeChordRoot(), chordId });
  }

  getRootIndex(note: NoteIdentity): number {
    const exact = this.theory.roots.findIndex(r => r.letterIndex === note.letterIndex && r.accidental === note.accidental);
    if (exact >= 0) return exact;
    return this.theory.roots.findIndex(r => r.pitchClass === note.pitchClass);
  }
}
