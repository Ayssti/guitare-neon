import { computed, effect, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState
} from '@ngrx/signals';
import {
  ChordVoicing,
  DiatonicChord,
  DisplayMode,
  InstrumentMode,
  NotationLang,
  NoteIdentity,
  PianoVoicing,
  TuningDefinition
} from '../models/music.models';
import { KEY_ROOTS, MusicTheoryService } from '../services/music-theory.service';
import { AudioEngineService } from '../services/audio-engine.service';
import { withStorageSync } from './features/with-storage-sync.feature';

export type ExplorerTool = 'none' | 'circle' | 'improv';
export type UiTheme = 'solarized' | 'rosewood';
export type AppTab = 'explorer' | 'songs';

export interface PreviewChord {
  root: NoteIdentity;
  chordId: string;
}

export interface HarmonicContextUpdate {
  keyRoot: NoteIdentity;
  scaleId: string;
  chordRoot: NoteIdentity;
  chordId: string;
  chordBass?: NoteIdentity | null;
  capoFret?: number;
  previewChord?: PreviewChord | null;
}

export interface AppState {
  lang: NotationLang;
  displayMode: DisplayMode;
  instrumentMode: InstrumentMode;
  activeTab: AppTab;
  selectedTuningId: string;
  guitar7Strings: boolean;
  bass5Strings: boolean;
  keyRoot: NoteIdentity;
  scaleId: string;
  useSeventhChords: boolean;
  activeChordRoot: NoteIdentity;
  activeChordId: string;
  activeChordBass: NoteIdentity | null;
  activeVoicing: ChordVoicing | null;
  activePianoVoicing: PianoVoicing | null;
  activeCapoFret: number;
  activeTool: ExplorerTool;
  reverseMode: boolean;
  guideTonesMode: boolean;
  voiceLeadingMode: boolean;
  leftHanded: boolean;
  theme: UiTheme;
  diagramExpanded: boolean;
  previewChord: PreviewChord | null;
  selectedGuitarFrets: (number | null)[];
  selectedPianoMidi: number[];
}

const initialState: AppState = {
  lang: 'EN',
  displayMode: 'NOTES',
  instrumentMode: 'guitar',
  activeTab: 'explorer',
  selectedTuningId: 'standard',
  guitar7Strings: false,
  bass5Strings: false,
  keyRoot: KEY_ROOTS[0],
  scaleId: 'major',
  useSeventhChords: true,
  activeChordRoot: KEY_ROOTS[0],
  activeChordId: 'maj7',
  activeChordBass: null,
  activeVoicing: null,
  activePianoVoicing: null,
  activeCapoFret: 0,
  activeTool: 'none',
  reverseMode: false,
  guideTonesMode: false,
  voiceLeadingMode: false,
  leftHanded: false,
  theme: 'solarized',
  diagramExpanded: false,
  previewChord: null,
  selectedGuitarFrets: [null, null, null, null, null, null],
  selectedPianoMidi: []
};

const ALLOWED_STATE_KEYS = new Set<string>(Object.keys(initialState));

function parsePersistedState(raw: string): Partial<AppState> {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') return {};
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
    if (ALLOWED_STATE_KEYS.has(k) && v !== undefined) {
      result[k] = v;
    }
  }
  return result as Partial<AppState>;
}

function readLegacyPrefs(storage: Storage): Partial<AppState> | null {
  const prevRaw = storage.getItem('guitare_neon_preferences');
  if (prevRaw) {
    try {
      const prev = parsePersistedState(prevRaw);
      if (Object.keys(prev).length > 0) return prev;
    } catch {
      // ignore malformed previous key
    }
  }
  const themeRaw = storage.getItem('gn_theme');
  const leftyRaw = storage.getItem('gn_left_handed');
  const expandedRaw = storage.getItem('guitare-neon-diagram-expanded');
  if (themeRaw === null && leftyRaw === null && expandedRaw === null) {
    return null;
  }
  return {
    ...(themeRaw === 'rosewood' || themeRaw === 'solarized' ? { theme: themeRaw } : {}),
    ...(leftyRaw !== null ? { leftHanded: leftyRaw === '1' } : {}),
    ...(expandedRaw !== null ? { diagramExpanded: expandedRaw === '1' } : {})
  };
}

export const AppStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withStorageSync<AppState>({
    key: 'guitare_neon_state',
    parse: parsePersistedState,
    readLegacy: readLegacyPrefs
  }),
  withProps(() => ({
    _theory: inject(MusicTheoryService),
    _audio: inject(AudioEngineService)
  })),
  withComputed(({
    _theory,
    instrumentMode,
    bass5Strings,
    guitar7Strings,
    selectedTuningId,
    selectedPianoMidi,
    selectedGuitarFrets,
    keyRoot,
    scaleId,
    useSeventhChords,
    activeChordRoot,
    activeChordId
  }) => {
    const extendedStrings = computed<boolean>(() =>
      instrumentMode() === 'bass' ? bass5Strings() : guitar7Strings()
    );

    const availableTunings = computed<TuningDefinition[]>(() => {
      const mode = instrumentMode() === 'bass' ? 'bass' : 'guitar';
      return _theory.getTuningsForInstrument(mode, extendedStrings());
    });

    const currentTuning = computed<TuningDefinition>(() => {
      const list = availableTunings();
      return list.find(t => t.id === selectedTuningId()) ?? list[0];
    });

    const reverseMidiNotes = computed<number[]>(() => {
      if (instrumentMode() === 'piano') {
        return selectedPianoMidi();
      }
      const tuning = currentTuning();
      const out: number[] = [];
      selectedGuitarFrets().forEach((fret, s) => {
        if (fret !== null && s < tuning.midiNotes.length) {
          out.push(tuning.midiNotes[s] + fret);
        }
      });
      return out;
    });

    const scaleNotes = computed<NoteIdentity[]>(() =>
      _theory.getScaleNotes(keyRoot(), scaleId())
    );

    const diatonicChords = computed<DiatonicChord[]>(() =>
      _theory.getDiatonicChords(keyRoot(), scaleId(), useSeventhChords())
    );

    const activeChordNotes = computed<NoteIdentity[]>(() =>
      _theory.getChordNotes(activeChordRoot(), activeChordId())
    );

    return {
      extendedStrings,
      availableTunings,
      currentTuning,
      reverseMidiNotes,
      scaleNotes,
      diatonicChords,
      activeChordNotes
    };
  }),
  withMethods(store => {
    const { _theory, _audio } = store;

    const syncFirstDiatonicChord = (fallbackRoot?: NoteIdentity): void => {
      const diatonics = store.diatonicChords();
      if (diatonics.length > 0) {
        patchState(store, {
          activeChordRoot: diatonics[0].root,
          activeChordId: diatonics[0].chordId
        });
      } else if (fallbackRoot) {
        patchState(store, { activeChordRoot: fallbackRoot });
      }
    };

    const playCurrentChord = (): void => {
      const chordDef = _theory.getChordById(store.activeChordId());
      const octaveBase = store.instrumentMode() === 'bass' ? 36 : 48;
      const baseMidi = octaveBase + store.activeChordRoot().pitchClass;
      const notes: number[] = [];
      chordDef.intervals.forEach((interval, idx) => {
        let note = baseMidi + interval;
        while (idx > 0 && note <= notes[idx - 1]) {
          note += 12;
        }
        notes.push(note);
      });
      const bass = store.activeChordBass();
      if (bass && bass.pitchClass !== store.activeChordRoot().pitchClass) {
        let bassMidi = octaveBase - 12 + bass.pitchClass;
        if (bassMidi < 28) bassMidi += 12;
        notes.unshift(bassMidi);
      }
      _audio.playChordStrum(notes, 0.055, 1.8);
    };

    const playCurrentScale = (): void => {
      const scaleDef = _theory.getScaleById(store.scaleId());
      const octaveBase = store.instrumentMode() === 'bass' ? 36 : 48;
      const baseMidi = octaveBase + store.keyRoot().pitchClass;
      const notes = [...scaleDef.intervals.map(i => baseMidi + i), baseMidi + 12];
      _audio.playScaleSequence(notes, 0.25);
    };

    return {
      setLang(lang: NotationLang): void {
        patchState(store, { lang });
      },

      setDisplayMode(displayMode: DisplayMode): void {
        patchState(store, { displayMode });
      },

      setSelectedTuningId(selectedTuningId: string): void {
        patchState(store, { selectedTuningId });
      },

      setUseSeventhChords(useSeventhChords: boolean): void {
        patchState(store, { useSeventhChords });
      },

      setGuideTonesMode(guideTonesMode: boolean): void {
        patchState(store, { guideTonesMode });
      },

      setVoiceLeadingMode(voiceLeadingMode: boolean): void {
        patchState(store, { voiceLeadingMode });
      },

      setPreviewChord(previewChord: PreviewChord | null): void {
        patchState(store, { previewChord });
      },

      setActiveVoicing(activeVoicing: ChordVoicing | null): void {
        patchState(store, { activeVoicing });
      },

      setActivePianoVoicing(activePianoVoicing: PianoVoicing | null): void {
        patchState(store, { activePianoVoicing });
      },

      setTheme(theme: UiTheme): void {
        patchState(store, { theme });
      },

      toggleTheme(): void {
        patchState(store, ({ theme }): Partial<AppState> => ({
          theme: theme === 'solarized' ? 'rosewood' : 'solarized'
        }));
      },

      setLeftHanded(leftHanded: boolean): void {
        patchState(store, { leftHanded });
      },

      setDiagramExpanded(diagramExpanded: boolean): void {
        patchState(store, { diagramExpanded });
      },

      toggleDiagramExpanded(): void {
        patchState(store, ({ diagramExpanded }) => ({
          diagramExpanded: !diagramExpanded
        }));
      },

      setActiveTab(activeTab: AppTab): void {
        patchState(store, {
          activeTab,
          previewChord: null,
          ...(activeTab === 'explorer' ? { activeCapoFret: 0 } : { reverseMode: false })
        });
      },

      setInstrumentMode(instrumentMode: InstrumentMode): void {
        patchState(store, {
          instrumentMode,
          ...(instrumentMode !== 'guitar' ? { activeCapoFret: 0 } : {})
        });
        _audio.setInstrument(instrumentMode);
        if (instrumentMode !== 'piano') {
          const list = store.availableTunings();
          const nextTuningId = list.some(t => t.id === store.selectedTuningId())
            ? store.selectedTuningId()
            : list[0].id;
          patchState(store, {
            selectedTuningId: nextTuningId,
            selectedGuitarFrets: Array.from({ length: list[0].midiNotes.length }, () => null)
          });
        }
      },

      setExtendedStrings(extended: boolean): void {
        patchState(
          store,
          store.instrumentMode() === 'bass'
            ? { bass5Strings: extended }
            : { guitar7Strings: extended }
        );
        const list = store.availableTunings();
        patchState(store, {
          selectedTuningId: list[0].id,
          selectedGuitarFrets: Array.from({ length: list[0].midiNotes.length }, () => null)
        });
      },

      toggleExplorerTool(tool: ExplorerTool): void {
        patchState(store, ({ activeTool }) => {
          const next: ExplorerTool = activeTool === tool ? 'none' : tool;
          return {
            activeTool: next,
            ...(next !== 'improv' ? { guideTonesMode: false } : {}),
            ...(next === 'none' ? { previewChord: null } : {})
          };
        });
      },

      toggleReverseMode(): void {
        patchState(store, ({ reverseMode }) => {
          const next = !reverseMode;
          return {
            reverseMode: next,
            ...(next ? { guideTonesMode: false } : {})
          };
        });
      },

      pickGuitarFret(ev: { stringIdx: number; fret: number; midi: number }): void {
        const count = store.currentTuning().midiNotes.length;
        patchState(store, ({ selectedGuitarFrets }) => {
          const copy = Array.from({ length: count }, (_, i) => selectedGuitarFrets[i] ?? null);
          copy[ev.stringIdx] = copy[ev.stringIdx] === ev.fret ? null : ev.fret;
          return { selectedGuitarFrets: copy };
        });
      },

      pickPianoKey(midi: number): void {
        patchState(store, ({ selectedPianoMidi }) => ({
          selectedPianoMidi: selectedPianoMidi.includes(midi)
            ? selectedPianoMidi.filter(n => n !== midi)
            : [...selectedPianoMidi, midi].sort((a, b) => a - b)
        }));
      },

      clearReverseNotes(): void {
        const count = store.currentTuning().midiNotes.length;
        patchState(store, {
          selectedGuitarFrets: Array.from({ length: count }, () => null),
          selectedPianoMidi: []
        });
      },

      playReverseNotes(): void {
        const notes = store.reverseMidiNotes();
        if (notes.length > 0) {
          _audio.playChordStrum(notes, 0.04, 1.6);
        }
      },

      applyReverseChord(ev: { root: NoteIdentity; chordId: string; bass?: NoteIdentity | null }): void {
        patchState(store, {
          activeChordRoot: ev.root,
          activeChordId: ev.chordId,
          activeChordBass: ev.bass ?? null,
          reverseMode: false
        });
        playCurrentChord();
      },

      applyReverseScale(ev: { root: NoteIdentity; scaleId: string }): void {
        patchState(store, {
          keyRoot: ev.root,
          scaleId: ev.scaleId,
          reverseMode: false
        });
      },

      selectKeyAndScale(ev: { root: NoteIdentity; scaleId: string }): void {
        patchState(store, {
          keyRoot: ev.root,
          scaleId: ev.scaleId,
          activeChordBass: null
        });
        syncFirstDiatonicChord();
      },

      applyScaleOnly(ev: { root: NoteIdentity; scaleId: string }): void {
        patchState(store, {
          keyRoot: ev.root,
          scaleId: ev.scaleId
        });
      },

      setKeyRoot(keyRoot: NoteIdentity): void {
        patchState(store, { keyRoot, activeChordBass: null });
        syncFirstDiatonicChord(keyRoot);
      },

      setScaleId(scaleId: string): void {
        patchState(store, { scaleId, activeChordBass: null });
        syncFirstDiatonicChord();
      },

      selectChord(ev: { root: NoteIdentity; chordId: string; bass?: NoteIdentity | null }): void {
        patchState(store, {
          activeChordRoot: ev.root,
          activeChordId: ev.chordId,
          activeChordBass: ev.bass ?? null
        });
      },

      applyHarmonicContext(state: HarmonicContextUpdate): void {
        patchState(store, {
          keyRoot: state.keyRoot,
          scaleId: state.scaleId,
          activeChordRoot: state.chordRoot,
          activeChordId: state.chordId,
          activeChordBass: state.chordBass ?? null,
          activeCapoFret: state.capoFret ?? 0,
          previewChord: state.previewChord ?? null
        });
      },

      enterSongsTab(): void {
        patchState(store, {
          guideTonesMode: false,
          previewChord: null,
          activeTool: 'none',
          activeTab: 'songs',
          reverseMode: false
        });
      },

      playCurrentScale,
      playCurrentChord
    };
  }),
  withHooks({
    onInit(store) {
      effect(() => {
        store._audio.setInstrument(store.instrumentMode());
      });

      effect(() => {
        const theme = store.theme();
        const rootEl = document.documentElement;
        if (theme === 'rosewood') {
          rootEl.setAttribute('data-theme', 'rosewood');
        } else {
          rootEl.removeAttribute('data-theme');
        }
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) {
          metaTheme.setAttribute('content', theme === 'rosewood' ? '#121212' : '#002b36');
        }
      });
    }
  })
);
