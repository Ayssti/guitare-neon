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
import { SongPlayerComponent } from './components/song-player/song-player.component';
import type { ActiveSongState } from './components/song-player/song-player.component';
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
  readonly guitar7Strings = signal<boolean>(false);
  readonly bass5Strings = signal<boolean>(false);
  readonly keyRoot = signal<NoteIdentity>(this.theory.roots[0]); // Do / C
  readonly scaleId = signal<string>('major');
  readonly useSeventhChords = signal<boolean>(true);

  readonly activeChordRoot = signal<NoteIdentity>(this.theory.roots[0]);
  readonly activeChordId = signal<string>('maj7');
  readonly activeChordBass = signal<NoteIdentity | null>(null);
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
  readonly diagramExpanded = signal<boolean>(this.loadDiagramExpanded());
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

  readonly extendedStrings = computed<boolean>(() =>
    this.instrumentMode() === 'bass' ? this.bass5Strings() : this.guitar7Strings()
  );

  readonly availableTunings = computed<TuningDefinition[]>(() => {
    const mode = this.instrumentMode() === 'bass' ? 'bass' : 'guitar';
    return this.theory.getTuningsForInstrument(mode, this.extendedStrings());
  });

  readonly currentTuning = computed<TuningDefinition>(() => {
    const list = this.availableTunings();
    return list.find(t => t.id === this.selectedTuningId()) ?? list[0];
  });

  readonly reverseMidiNotes = computed<number[]>(() => {
    if (this.instrumentMode() === 'piano') {
      return this.selectedPianoMidi();
    }
    const tuning = this.currentTuning();
    const out: number[] = [];
    this.selectedGuitarFrets().forEach((fret, s) => {
      if (fret !== null && s < tuning.midiNotes.length) out.push(tuning.midiNotes[s] + fret);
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
    if (mode !== 'guitar') {
      this.activeCapoFret.set(0);
    }
    if (mode !== 'piano') {
      const list = this.availableTunings();
      if (!list.some(t => t.id === this.selectedTuningId())) {
        this.selectedTuningId.set(list[0].id);
      }
      this.selectedGuitarFrets.set(Array.from({ length: list[0].midiNotes.length }, () => null));
    }
  }

  onExtendedStringsChange(extended: boolean): void {
    if (this.instrumentMode() === 'bass') {
      this.bass5Strings.set(extended);
    } else {
      this.guitar7Strings.set(extended);
    }
    const list = this.availableTunings();
    this.selectedTuningId.set(list[0].id);
    this.selectedGuitarFrets.set(Array.from({ length: list[0].midiNotes.length }, () => null));
  }

  toggleExplorerTool(tool: ExplorerTool): void {
    const next = this.activeTool() === tool ? 'none' : tool;
    this.activeTool.set(next);
    if (next !== 'improv') {
      this.guideTonesMode.set(false);
    }
    if (next === 'none') {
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
    const count = this.currentTuning().midiNotes.length;
    this.selectedGuitarFrets.update(prev => {
      const copy = Array.from({ length: count }, (_, i) => prev[i] ?? null);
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
    const count = this.currentTuning().midiNotes.length;
    this.selectedGuitarFrets.set(Array.from({ length: count }, () => null));
    this.selectedPianoMidi.set([]);
  }

  playReverseNotes(): void {
    const notes = this.reverseMidiNotes();
    if (notes.length > 0) {
      this.audio.playChordStrum(notes, 0.04, 1.6);
    }
  }

  onReverseApplyChord(ev: { root: NoteIdentity; chordId: string; bass?: NoteIdentity | null }): void {
    this.activeChordRoot.set(ev.root);
    this.activeChordId.set(ev.chordId);
    this.activeChordBass.set(ev.bass ?? null);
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
    this.activeChordBass.set(null);
    const diatonics = this.diatonicChords();
    if (diatonics.length > 0) {
      this.activeChordRoot.set(diatonics[0].root);
      this.activeChordId.set(diatonics[0].chordId);
    }
  }

  onOpenGeneratedInPlayer(songId: string): void {
    this.pendingSongId.set(songId);
    this.guideTonesMode.set(false);
    this.previewChord.set(null);
    this.activeTool.set('none');
    this.activeTab.set('songs');
  }

  onOpenCircleSongInPlayer(ev: { songId: string; enableVoiceLeading?: boolean }): void {
    if (ev.enableVoiceLeading) {
      this.voiceLeadingMode.set(true);
    }
    this.onOpenGeneratedInPlayer(ev.songId);
  }

  onKeyRootChange(root: NoteIdentity): void {
    this.keyRoot.set(root);
    this.activeChordBass.set(null);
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
    this.activeChordBass.set(null);
    const diatonics = this.diatonicChords();
    if (diatonics.length > 0) {
      this.activeChordRoot.set(diatonics[0].root);
      this.activeChordId.set(diatonics[0].chordId);
    }
  }

  onChordSelect(event: { root: NoteIdentity; chordId: string; bass?: NoteIdentity | null }): void {
    this.activeChordRoot.set(event.root);
    this.activeChordId.set(event.chordId);
    this.activeChordBass.set(event.bass ?? null);
  }

  onSongStateSync(state: ActiveSongState): void {
    this.keyRoot.set(state.keyRoot);
    this.scaleId.set(state.scaleId);
    this.activeChordRoot.set(state.chordRoot);
    this.activeChordId.set(state.chordId);
    this.activeChordBass.set(state.chordBass ?? null);
    this.activeCapoFret.set(state.capoFret ?? 0);
    this.previewChord.set(state.previewChord ?? null);
  }

  onImprovApplyScale(ev: { root: NoteIdentity; scaleId: string }): void {
    this.keyRoot.set(ev.root);
    this.scaleId.set(ev.scaleId);
  }

  onDiagramExpandedChange(expanded: boolean): void {
    this.diagramExpanded.set(expanded);
    try {
      localStorage.setItem('guitare-neon-diagram-expanded', expanded ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  private loadDiagramExpanded(): boolean {
    try {
      return localStorage.getItem('guitare-neon-diagram-expanded') === '1';
    } catch {
      return false;
    }
  }

  playCurrentScale(): void {
    const scaleDef = this.theory.getScaleById(this.scaleId());
    const octaveBase = this.instrumentMode() === 'bass' ? 36 : 48;
    const baseMidi = octaveBase + this.keyRoot().pitchClass;
    const notes = [...scaleDef.intervals.map(i => baseMidi + i), baseMidi + 12];
    this.audio.playScaleSequence(notes, 0.25);
  }

  playCurrentChord(): void {
    const chordDef = this.theory.getChordById(this.activeChordId());
    const octaveBase = this.instrumentMode() === 'bass' ? 36 : 48;
    const baseMidi = octaveBase + this.activeChordRoot().pitchClass;
    const notes: number[] = [];
    chordDef.intervals.forEach((interval, idx) => {
      let note = baseMidi + interval;
      while (idx > 0 && note <= notes[idx - 1]) {
        note += 12;
      }
      notes.push(note);
    });
    const bass = this.activeChordBass();
    if (bass && bass.pitchClass !== this.activeChordRoot().pitchClass) {
      let bassMidi = octaveBase - 12 + bass.pitchClass;
      if (bassMidi < 28) bassMidi += 12;
      notes.unshift(bassMidi);
    }
    this.audio.playChordStrum(notes, 0.055, 1.8);
  }
}
