import { Component, computed, effect, inject, signal } from '@angular/core';
import {
  ChordVoicing,
  DiatonicChord,
  DisplayMode,
  InstrumentMode,
  NotationLang,
  NoteIdentity,
  PianoVoicing,
  TuningDefinition
} from './models/music.models';
import { MusicTheoryService } from './services/music-theory.service';
import { AudioEngineService } from './services/audio-engine.service';
import { I18nService } from './services/i18n.service';
import { HeaderComponent } from './components/header/header.component';
import { TheoryControlsComponent } from './components/theory-controls/theory-controls.component';
import { FretboardComponent } from './components/fretboard/fretboard.component';
import { ChordDiagramComponent } from './components/chord-diagram/chord-diagram.component';
import { PianoKeyboardComponent } from './components/piano-keyboard/piano-keyboard.component';
import { PianoChordPanelComponent } from './components/piano-chord-panel/piano-chord-panel.component';
import { ActiveSongState, SongPlayerComponent } from './components/song-player/song-player.component';
import { ReverseChordBarComponent } from './components/reverse-chord-bar/reverse-chord-bar.component';
import { CircleOfFifthsComponent } from './components/circle-of-fifths/circle-of-fifths.component';
import { ImprovProgressionComponent } from './components/improv-progression/improv-progression.component';

type ExplorerTool = 'none' | 'circle' | 'improv';
export type UiTheme = 'solarized' | 'rosewood';

@Component({
  selector: 'app-root',
  imports: [
    HeaderComponent,
    TheoryControlsComponent,
    FretboardComponent,
    ChordDiagramComponent,
    PianoKeyboardComponent,
    PianoChordPanelComponent,
    SongPlayerComponent,
    ReverseChordBarComponent,
    CircleOfFifthsComponent,
    ImprovProgressionComponent
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  private readonly audio = inject(AudioEngineService);

  readonly lang = signal<NotationLang>('EN');
  readonly displayMode = signal<DisplayMode>('NOTES');
  readonly instrumentMode = signal<InstrumentMode>('guitar');
  readonly activeTab = signal<'explorer' | 'songs'>('explorer');

  readonly selectedTuningId = signal<string>('standard');
  readonly keyRoot = signal<NoteIdentity>(this.theory.roots[0]); // Do / C
  readonly scaleId = signal<string>('major');
  readonly useSeventhChords = signal<boolean>(true);

  readonly activeChordRoot = signal<NoteIdentity>(this.theory.roots[0]);
  readonly activeChordId = signal<string>('maj7');
  readonly activeVoicing = signal<ChordVoicing | null>(null);
  readonly activePianoVoicing = signal<PianoVoicing | null>(null);
  readonly activeCapoFret = signal<number>(0);
  readonly pendingSongId = signal<string | null>(null);

  // Outils discrets de l'explorateur (tous fermés par défaut)
  readonly activeTool = signal<ExplorerTool>('none');
  readonly reverseMode = signal<boolean>(false);
  readonly guideTonesMode = signal<boolean>(false);
  readonly voiceLeadingMode = signal<boolean>(false);
  readonly leftHanded = signal<boolean>(this.loadLeftHanded());
  readonly theme = signal<UiTheme>(this.loadTheme());
  readonly previewChord = signal<{ root: NoteIdentity; chordId: string } | null>(null);

  constructor() {
    effect(() => {
      const t = this.theme();
      const rootEl = document.documentElement;
      if (t === 'rosewood') {
        rootEl.setAttribute('data-theme', 'rosewood');
      } else {
        rootEl.removeAttribute('data-theme');
      }
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', t === 'rosewood' ? '#121212' : '#002b36');
      }
    });
  }

  // Notes sélectionnées en mode Détecteur d'accord inversé
  readonly selectedGuitarFrets = signal<(number | null)[]>([null, null, null, null, null, null]);
  readonly selectedPianoMidi = signal<number[]>([]);

  readonly currentTuning = computed<TuningDefinition>(() =>
    this.theory.tunings.find(t => t.id === this.selectedTuningId()) ?? this.theory.tunings[0]
  );

  readonly reverseMidiNotes = computed<number[]>(() => {
    if (this.instrumentMode() === 'piano') {
      return this.selectedPianoMidi();
    }
    const tuning = this.currentTuning();
    const out: number[] = [];
    this.selectedGuitarFrets().forEach((fret, s) => {
      if (fret !== null) out.push(tuning.midiNotes[s] + fret);
    });
    return out;
  });

  readonly scaleNotes = computed<NoteIdentity[]>(() =>
    this.theory.getScaleNotes(this.keyRoot(), this.scaleId())
  );

  readonly diatonicChords = computed<DiatonicChord[]>(() =>
    this.theory.getDiatonicChords(this.keyRoot(), this.scaleId(), this.useSeventhChords())
  );

  readonly activeChordNotes = computed<NoteIdentity[]>(() =>
    this.theory.getChordNotes(this.activeChordRoot(), this.activeChordId())
  );

  private loadTheme(): UiTheme {
    try {
      return localStorage.getItem('gn_theme') === 'rosewood' ? 'rosewood' : 'solarized';
    } catch {
      return 'solarized';
    }
  }

  onThemeChange(t: UiTheme): void {
    this.theme.set(t);
    try {
      localStorage.setItem('gn_theme', t);
    } catch {
      // ignore storage errors
    }
  }

  private loadLeftHanded(): boolean {
    try {
      return localStorage.getItem('gn_left_handed') === '1';
    } catch {
      return false;
    }
  }

  onLeftHandedChange(val: boolean): void {
    this.leftHanded.set(val);
    try {
      localStorage.setItem('gn_left_handed', val ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  onTabChange(tab: 'explorer' | 'songs'): void {
    this.activeTab.set(tab);
    this.previewChord.set(null);
    if (tab === 'explorer') {
      this.activeCapoFret.set(0);
    } else {
      this.reverseMode.set(false);
    }
  }

  onInstrumentModeChange(mode: InstrumentMode): void {
    this.instrumentMode.set(mode);
    this.audio.setInstrument(mode);
    if (mode === 'piano') {
      this.activeCapoFret.set(0);
    }
  }

  toggleExplorerTool(tool: ExplorerTool): void {
    const next = this.activeTool() === tool ? 'none' : tool;
    this.activeTool.set(next);
    if (next !== 'improv') {
      this.guideTonesMode.set(false);
      this.previewChord.set(null);
    }
  }

  toggleReverseMode(): void {
    const next = !this.reverseMode();
    this.reverseMode.set(next);
    if (next) {
      this.guideTonesMode.set(false);
    }
  }

  onGuitarFretPick(ev: { stringIdx: number; fret: number; midi: number }): void {
    this.selectedGuitarFrets.update(prev => {
      const copy = [...prev];
      copy[ev.stringIdx] = copy[ev.stringIdx] === ev.fret ? null : ev.fret;
      return copy;
    });
  }

  onPianoKeyPick(midi: number): void {
    this.selectedPianoMidi.update(prev =>
      prev.includes(midi) ? prev.filter(n => n !== midi) : [...prev, midi].sort((a, b) => a - b)
    );
  }

  clearReverseNotes(): void {
    this.selectedGuitarFrets.set([null, null, null, null, null, null]);
    this.selectedPianoMidi.set([]);
  }

  playReverseNotes(): void {
    const notes = this.reverseMidiNotes();
    if (notes.length > 0) {
      this.audio.playChordStrum(notes, 0.04, 1.6);
    }
  }

  onReverseApplyChord(ev: { root: NoteIdentity; chordId: string }): void {
    this.activeChordRoot.set(ev.root);
    this.activeChordId.set(ev.chordId);
    this.reverseMode.set(false);
    this.playCurrentChord();
  }

  onReverseApplyScale(ev: { root: NoteIdentity; scaleId: string }): void {
    this.keyRoot.set(ev.root);
    this.scaleId.set(ev.scaleId);
    this.reverseMode.set(false);
  }

  onCircleKeySelect(ev: { root: NoteIdentity; scaleId: string }): void {
    this.keyRoot.set(ev.root);
    this.scaleId.set(ev.scaleId);
    const diatonics = this.diatonicChords();
    if (diatonics.length > 0) {
      this.activeChordRoot.set(diatonics[0].root);
      this.activeChordId.set(diatonics[0].chordId);
    }
  }

  onOpenGeneratedInPlayer(songId: string): void {
    this.pendingSongId.set(songId);
    this.guideTonesMode.set(false);
    this.activeTool.set('none');
    this.activeTab.set('songs');
  }

  onKeyRootChange(root: NoteIdentity): void {
    this.keyRoot.set(root);
    const diatonics = this.diatonicChords();
    if (diatonics.length > 0) {
      this.activeChordRoot.set(diatonics[0].root);
      this.activeChordId.set(diatonics[0].chordId);
    } else {
      this.activeChordRoot.set(root);
    }
  }

  onScaleIdChange(scaleId: string): void {
    this.scaleId.set(scaleId);
    const diatonics = this.diatonicChords();
    if (diatonics.length > 0) {
      this.activeChordRoot.set(diatonics[0].root);
      this.activeChordId.set(diatonics[0].chordId);
    }
  }

  onChordSelect(event: { root: NoteIdentity; chordId: string }): void {
    this.activeChordRoot.set(event.root);
    this.activeChordId.set(event.chordId);
  }

  onSongStateSync(state: ActiveSongState): void {
    this.keyRoot.set(state.keyRoot);
    this.scaleId.set(state.scaleId);
    this.activeChordRoot.set(state.chordRoot);
    this.activeChordId.set(state.chordId);
    this.activeCapoFret.set(state.capoFret ?? 0);
    this.previewChord.set(state.previewChord ?? null);
  }

  onImprovApplyScale(ev: { root: NoteIdentity; scaleId: string }): void {
    this.keyRoot.set(ev.root);
    this.scaleId.set(ev.scaleId);
  }

  playCurrentScale(): void {
    const scaleDef = this.theory.getScaleById(this.scaleId());
    const baseMidi = 48 + this.keyRoot().pitchClass;
    const notes = [...scaleDef.intervals.map(i => baseMidi + i), baseMidi + 12];
    this.audio.playScaleSequence(notes, 0.25);
  }

  playCurrentChord(): void {
    const chordDef = this.theory.getChordById(this.activeChordId());
    const baseMidi = 48 + this.activeChordRoot().pitchClass;
    const notes = chordDef.intervals.map((i, idx) => baseMidi + i + (idx > 0 && i < 3 ? 12 : 0));
    this.audio.playChordStrum(notes, 0.055, 1.8);
  }
}
