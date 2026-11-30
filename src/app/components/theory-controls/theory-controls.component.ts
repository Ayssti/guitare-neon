import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  ChordDefinition,
  DiatonicChord,
  InstrumentMode,
  NotationLang,
  NoteIdentity,
  ScaleDefinition
} from '../../models/music.models';
import {
  ChordSuggestionItem,
  ChordSuggestionsBundle,
  MusicTheoryService,
  ScaleInsight,
  ScaleShortcutItem
} from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-theory-controls',
  templateUrl: './theory-controls.component.html',
  styleUrl: './theory-controls.component.scss'
})
export class TheoryControlsComponent {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  private readonly audio = inject(AudioEngineService);

  readonly lang = input<NotationLang>('FR');
  readonly instrumentMode = input<InstrumentMode>('guitar');
  readonly keyRoot = input.required<NoteIdentity>();
  readonly scaleId = input<string>('major');
  readonly scaleNotes = input<NoteIdentity[]>([]);
  readonly diatonicChords = input<DiatonicChord[]>([]);
  readonly useSeventhChords = input<boolean>(true);

  readonly activeChordRoot = input.required<NoteIdentity>();
  readonly activeChordId = input<string>('maj7');
  readonly activeChordBass = input<NoteIdentity | null>(null);
  readonly activeChordNotes = input<NoteIdentity[]>([]);

  readonly keyRootChange = output<NoteIdentity>();
  readonly scaleIdChange = output<string>();
  readonly applyScaleShortcut = output<{ root: NoteIdentity; scaleId: string }>();
  readonly seventhToggleChange = output<boolean>();
  readonly chordSelect = output<{ root: NoteIdentity; chordId: string; bass?: NoteIdentity | null }>();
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

  readonly showScaleDetails = signal<boolean>(false);
  readonly showSuggestions = signal<boolean>(true);

  readonly scaleInsight = computed<ScaleInsight>(() =>
    this.theory.getScaleInsight(this.keyRoot(), this.scaleId(), this.lang(), this.i18n.lang())
  );

  readonly suggestions = computed<ChordSuggestionsBundle>(() =>
    this.theory.getChordSuggestions(
      this.activeChordRoot(),
      this.activeChordId(),
      this.keyRoot(),
      this.scaleId(),
      this.i18n.lang()
    )
  );

  playScaleDegree(index: number): void {
    const iv = this.currentScale().intervals[index];
    if (iv === undefined) return;
    const octaveBase = this.instrumentMode() === 'bass' ? 36 : 48;
    const midi = octaveBase + this.keyRoot().pitchClass + iv;
    this.audio.playNote(midi, 1.35, 0, this.instrumentMode() === 'bass' ? 0.28 : 0.22);
  }

  pickScaleShortcut(item: ScaleShortcutItem): void {
    this.applyScaleShortcut.emit({ root: item.root, scaleId: item.scaleId });
  }

  pickSuggestion(item: ChordSuggestionItem): void {
    this.chordSelect.emit({ root: item.root, chordId: item.chordId });
    this.playChord.emit();
  }

  onKeyRootSelect(event: Event): void {
    const idx = Number((event.target as HTMLSelectElement).value);
    this.keyRootChange.emit(this.theory.roots[idx]);
  }

  onScaleSelect(event: Event): void {
    this.scaleIdChange.emit((event.target as HTMLSelectElement).value);
  }

  onChordRootSelect(event: Event): void {
    const idx = Number((event.target as HTMLSelectElement).value);
    const nextRoot = this.theory.roots[idx];
    const bass = this.activeChordBass();
    const keepBass = bass && bass.pitchClass !== nextRoot.pitchClass ? bass : null;
    this.chordSelect.emit({ root: nextRoot, chordId: this.activeChordId(), bass: keepBass });
  }

  onChordQualitySelect(event: Event): void {
    const chordId = (event.target as HTMLSelectElement).value;
    this.chordSelect.emit({ root: this.activeChordRoot(), chordId, bass: this.activeChordBass() });
  }

  onChordBassSelect(event: Event): void {
    const idx = Number((event.target as HTMLSelectElement).value);
    const bass = idx >= 0 ? this.theory.roots[idx] : null;
    const effective = bass && bass.pitchClass !== this.activeChordRoot().pitchClass ? bass : null;
    this.chordSelect.emit({ root: this.activeChordRoot(), chordId: this.activeChordId(), bass: effective });
    this.playChord.emit();
  }

  getBassOptionLabel(note: NoteIdentity): string {
    const base = `/${this.theory.formatNote(note, this.lang())}`;
    const chordNotes = this.activeChordNotes();
    const matchIdx = chordNotes.findIndex(n => n.pitchClass === note.pitchClass);
    if (matchIdx > 0) {
      const iv = this.theory.formatInterval(this.currentChord().intervalLabels[matchIdx]);
      return `${base} (${iv})`;
    }
    return base;
  }

  getActiveBassIndex(): number {
    const bass = this.activeChordBass();
    if (!bass || bass.pitchClass === this.activeChordRoot().pitchClass) return -1;
    return this.getRootIndex(bass);
  }

  getRootIndex(note: NoteIdentity): number {
    const exact = this.theory.roots.findIndex(r => r.letterIndex === note.letterIndex && r.accidental === note.accidental);
    if (exact >= 0) return exact;
    return this.theory.roots.findIndex(r => r.pitchClass === note.pitchClass);
  }
}
