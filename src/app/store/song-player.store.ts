import { inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withMethods,
  withProps,
  withState
} from '@ngrx/signals';
import { NoteIdentity } from '../models/music.models';
import { AppStore, PreviewChord } from './app.store';
import { withStorageSync } from './features/with-storage-sync.feature';

export interface ActiveSongState {
  keyRoot: NoteIdentity;
  scaleId: string;
  chordRoot: NoteIdentity;
  chordId: string;
  chordBass?: NoteIdentity | null;
  capoFret?: number;
  previewChord?: PreviewChord | null;
}

export type SongViewMode = 'structured' | 'grid';
export type CompatibleScalesScope = 'section' | 'song';

export interface SongPlayerState {
  selectedSongId: string;
  pendingSongId: string | null;
  currentMeasureIdx: number;
  viewMode: SongViewMode;
  transposeSemitones: number;
  capoFret: number;
  compatibleScalesScope: CompatibleScalesScope;
  manualScaleOverride: { root: NoteIdentity; scaleId: string } | null;
  activeSongState: ActiveSongState | null;
}

const initialSongPlayerState: SongPlayerState = {
  selectedSongId: '',
  pendingSongId: null,
  currentMeasureIdx: 0,
  viewMode: 'structured',
  transposeSemitones: 0,
  capoFret: 0,
  compatibleScalesScope: 'section',
  manualScaleOverride: null,
  activeSongState: null
};

const ALLOWED_SONG_KEYS = new Set<string>(Object.keys(initialSongPlayerState));

function parsePersistedSongPlayerState(raw: string): Partial<SongPlayerState> {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') return {};
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
    if (ALLOWED_SONG_KEYS.has(k) && v !== undefined) {
      result[k] = v;
    }
  }
  return result as Partial<SongPlayerState>;
}

export const SongPlayerStore = signalStore(
  { providedIn: 'root' },
  withState(initialSongPlayerState),
  withStorageSync<SongPlayerState>({
    key: 'guitare_neon_song_player',
    parse: parsePersistedSongPlayerState
  }),
  withProps(() => ({
    _appStore: inject(AppStore)
  })),
  withMethods(store => {
    const { _appStore } = store;

    return {
      setSelectedSongId(selectedSongId: string): void {
        patchState(store, { selectedSongId });
      },

      clearPendingSongId(): void {
        patchState(store, { pendingSongId: null });
      },

      setCurrentMeasureIdx(currentMeasureIdx: number): void {
        patchState(store, { currentMeasureIdx });
      },

      setViewMode(viewMode: SongViewMode): void {
        patchState(store, { viewMode });
      },

      setTransposeSemitones(transposeSemitones: number): void {
        patchState(store, { transposeSemitones });
      },

      setCapoFret(capoFret: number): void {
        patchState(store, { capoFret: Math.max(0, Math.min(9, Number(capoFret) || 0)) });
      },

      resetTransposeAndCapo(): void {
        patchState(store, { transposeSemitones: 0, capoFret: 0 });
      },

      setCompatibleScalesScope(compatibleScalesScope: CompatibleScalesScope): void {
        patchState(store, { compatibleScalesScope });
      },

      setManualScaleOverride(manualScaleOverride: { root: NoteIdentity; scaleId: string } | null): void {
        patchState(store, { manualScaleOverride });
      },

      resetForSongSelection(selectedSongId: string): void {
        patchState(store, {
          selectedSongId,
          currentMeasureIdx: 0,
          manualScaleOverride: null,
          transposeSemitones: 0,
          capoFret: 0
        });
      },

      syncActiveSongState(activeSongState: ActiveSongState): void {
        patchState(store, { activeSongState });
        _appStore.applyHarmonicContext(activeSongState);
      },

      openSongInPlayer(songId: string, enableVoiceLeading = false): void {
        patchState(store, { pendingSongId: songId });
        if (enableVoiceLeading) {
          _appStore.setVoiceLeadingMode(true);
        }
        _appStore.enterSongsTab();
      }
    };
  })
);
