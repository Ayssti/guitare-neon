import { Component, ElementRef, OnDestroy, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoteIdentity, Song, SongMeasure } from '../../models/music.models';
import { MusicTheoryService, ProgressionScaleMatch } from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { SongStorageService } from '../../services/song-storage.service';
import { AudioStorageService } from '../../services/audio-storage.service';
import { AudioAnalysisService } from '../../services/audio-analysis.service';
import { AudioPitchShifter } from '../../services/audio-pitch-shifter';
import { I18nService } from '../../services/i18n.service';
import { SongLibraryComponent } from '../song-library/song-library.component';
import { AppStore } from '../../store/app.store';
import { ActiveSongState, SongPlayerStore } from '../../store/song-player.store';

export type { ActiveSongState };

export type SectionKind = 'intro' | 'verse' | 'prechorus' | 'chorus' | 'bridge' | 'outro' | 'default';

export interface SongSectionGroup {
  index: number;
  title: string;
  rawTitle: string;
  kind: SectionKind;
  startIdx: number;
  endIdx: number; // inclusif
  measures: { measure: SongMeasure; globalIndex: number }[];
  chordPreview: string;
}

@Component({
  selector: 'app-song-player',
  imports: [FormsModule, SongLibraryComponent],
  templateUrl: './song-player.component.html',
  styleUrl: './song-player.component.scss'
})
export class SongPlayerComponent implements OnInit, OnDestroy {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  readonly store = inject(AppStore);
  readonly songStore = inject(SongPlayerStore);
  private readonly audio = inject(AudioEngineService);
  private readonly storage = inject(SongStorageService);
  private readonly audioStorage = inject(AudioStorageService);
  private readonly audioAnalysis = inject(AudioAnalysisService);

  readonly sectionsContainer = viewChild<ElementRef<HTMLDivElement>>('sectionsContainer');

  readonly lang = this.store.lang;
  readonly tuning = this.store.currentTuning;
  readonly instrumentMode = this.store.instrumentMode;
  readonly voiceLeadingEnabled = this.store.voiceLeadingMode;

  readonly initialSongId = this.songStore.pendingSongId;
  readonly selectedSongId = this.songStore.selectedSongId;
  readonly currentMeasureIdx = this.songStore.currentMeasureIdx;
  readonly viewMode = this.songStore.viewMode;
  readonly transposeSemitones = this.songStore.transposeSemitones;
  readonly capoFret = this.songStore.capoFret;
  readonly compatibleScalesScope = this.songStore.compatibleScalesScope;
  readonly manualScaleOverride = this.songStore.manualScaleOverride;

  readonly songs = signal<Song[]>([]);
  readonly currentBeat = signal<number>(0);
  readonly isPlaying = signal<boolean>(false);

  metronomeEnabled = true;
  accompanimentEnabled = true;
  loopEnabled = true;

  // Panneaux pliables pour garder l'interface légère
  readonly showLibrary = signal<boolean>(false);
  readonly showQuickEditor = signal<boolean>(false);
  readonly showStructureEditor = signal<boolean>(false);
  readonly showMp3Calibration = signal<boolean>(false);
  readonly showTransposeBar = signal<boolean>(false);
  readonly showKeyEditor = signal<boolean>(false);
  readonly showCompatibleScales = signal<boolean>(false);
  readonly capoOptions = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  quickText = '';
  readonly editingMeasureIdx = signal<number | null>(null);
  readonly importError = signal<string>('');
  readonly isDraggingFile = signal<boolean>(false);

  // Import YouTube -> MP3 (popup)
  readonly isTauri = '__TAURI_INTERNALS__' in window;
  readonly showYoutubeImport = signal<boolean>(false);
  readonly youtubeUrl = signal<string>('');
  readonly youtubeError = signal<string>('');

  // Vue structurée
  readonly collapsedSections = signal<Set<number>>(new Set());
  readonly loopedSectionIdx = signal<number | null>(null);

  // État audio MP3 & BPM par défaut
  readonly isAnalyzing = signal<boolean>(false);
  readonly analysisStatus = signal<string>('');
  readonly hasAudioLoaded = signal<boolean>(false);
  readonly audioCurrentTime = signal<number>(0);
  readonly audioDuration = signal<number>(0);
  readonly audioPlaybackRate = signal<number>(1);
  readonly initialSongBpm = signal<number>(120);
  audioVolume = 0.85;

  private beatTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private lastBeatTimeMs = 0;
  private rafId: number | null = null;
  private audioSyncIntervalId: ReturnType<typeof setInterval> | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private pitchShifter: AudioPitchShifter | null = null;
  private currentAudioUrl: string | null = null;
  private lastSyncedMeasure = -1;
  private lastSyncedBeat = -1;
  private lastLoopSeekMs = 0;

  readonly hasSongs = computed<boolean>(() => this.songs().length > 0);

  readonly parsedYoutubeId = computed<string | null>(() => {
    const raw = this.youtubeUrl().trim();
    if (!raw) return null;
    try {
      const u = new URL(raw);
      const host = u.hostname.toLowerCase();
      if (host === 'youtu.be') {
        const id = u.pathname.replace(/^\/+/, '').split('/')[0];
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (
        host === 'youtube.com' ||
        host === 'www.youtube.com' ||
        host === 'm.youtube.com' ||
        host === 'music.youtube.com'
      ) {
        const v = u.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
        const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/);
        return m ? m[1] : null;
      }
      return null;
    } catch {
      return null;
    }
  });

  readonly activeSong = computed<Song>(() => {
    const list = this.songs();
    return list.find(s => s.id === this.selectedSongId()) ?? list[0];
  });

  readonly defaultBpm = computed<number>(() => {
    const song = this.activeSong();
    if (!song) return 120;
    return song.audioTrackId ? Math.round(song.audioOriginalBpm || this.initialSongBpm()) : this.initialSongBpm();
  });

  readonly songSections = computed<SongSectionGroup[]>(() => {
    const song = this.activeSong();
    const lang = this.lang();
    if (!song || song.measures.length === 0) return [];

    const groups: SongSectionGroup[] = [];
    let current: SongSectionGroup | null = null;

    song.measures.forEach((measure, idx) => {
      const hasSectionMarker = measure.section !== undefined;
      if (hasSectionMarker || !current) {
        const rawTitle = measure.section ?? this.i18n.t('player.gridDefault');
        const title = rawTitle.trim() || this.i18n.t('player.gridDefault');
        current = {
          index: groups.length,
          title,
          rawTitle,
          kind: this.classifySectionKind(title),
          startIdx: idx,
          endIdx: idx,
          measures: [{ measure, globalIndex: idx }],
          chordPreview: ''
        };
        groups.push(current);
      } else {
        current.endIdx = idx;
        current.measures.push({ measure, globalIndex: idx });
      }
    });

    for (const g of groups) {
      const previewChords = g.measures
        .slice(0, 4)
        .map(item => {
          const parsed = this.theory.parseChordSymbol(item.measure.chord);
          return parsed ? this.theory.formatChordName(parsed.root, parsed.chordId, lang) : item.measure.chord;
        });
      g.chordPreview = previewChords.join(' · ') + (g.measures.length > 4 ? ' …' : '');
    }

    return groups;
  });

  readonly activeSectionIndex = computed<number>(() => {
    const cur = this.currentMeasureIdx();
    const sections = this.songSections();
    const found = sections.findIndex(s => cur >= s.startIdx && cur <= s.endIdx);
    return found >= 0 ? found : 0;
  });

  readonly effectiveContext = computed<{ keyRootStr: string; scaleId: string }>(() => {
    const song = this.activeSong();
    if (!song) return { keyRootStr: 'C', scaleId: 'major' };
    let keyRootStr = song.defaultKeyRoot;
    let scaleId = song.defaultScaleId;
    const idxLimit = this.currentMeasureIdx();
    for (let i = 0; i <= idxLimit && i < song.measures.length; i++) {
      const m = song.measures[i];
      if (m.keyRoot) keyRootStr = m.keyRoot;
      if (m.keyScaleId) scaleId = m.keyScaleId;
    }
    return { keyRootStr, scaleId };
  });

  readonly effectiveCapo = computed<number>(() =>
    this.instrumentMode() === 'guitar' ? this.capoFret() : 0
  );

  // Décalage des formes d'accords affichées (transposition réelle moins le Capo virtuel)
  readonly displaySemitoneShift = computed<number>(() =>
    this.transposeSemitones() - this.effectiveCapo()
  );

  readonly compatibleScales = computed<ProgressionScaleMatch[]>(() => {
    const song = this.activeSong();
    if (!song || song.measures.length === 0) return [];
    const shift = this.displaySemitoneShift();
    const scope = this.compatibleScalesScope();
    const sections = this.songSections();
    const activeSec = sections[this.activeSectionIndex()];
    const targetMeasures =
      scope === 'section' && activeSec
        ? activeSec.measures.map(m => m.measure)
        : song.measures;

    const chords: { root: NoteIdentity; chordId: string }[] = [];
    for (const m of targetMeasures) {
      const parsed = this.theory.parseChordSymbol(m.chord);
      if (!parsed) continue;
      const root = shift ? this.theory.transposeNote(parsed.root, shift) : parsed.root;
      chords.push({ root, chordId: parsed.chordId });
    }
    return this.theory.findCompatibleScalesForProgression(chords, 6);
  });

  // Prévisualisation du prochain accord 1 temps avant le changement de mesure
  readonly nextChordPreview = computed<{ root: NoteIdentity; chordId: string } | null>(() => {
    if (!this.isPlaying()) return null;
    const song = this.activeSong();
    if (!song || song.measures.length < 2) return null;

    const idx = this.currentMeasureIdx();
    const curMeasure = song.measures[idx];
    if (!curMeasure) return null;

    const beatsInBar = Math.max(1, curMeasure.beats || 4);
    if (this.currentBeat() !== beatsInBar - 1) return null;

    let nextIdx: number | null = null;
    const loopSecIdx = this.loopedSectionIdx();
    if (loopSecIdx !== null) {
      const sec = this.songSections()[loopSecIdx];
      if (sec) {
        nextIdx = idx >= sec.endIdx ? sec.startIdx : idx + 1;
      }
    }
    if (nextIdx === null) {
      if (idx + 1 < song.measures.length) {
        nextIdx = idx + 1;
      } else if (this.loopEnabled) {
        nextIdx = 0;
      } else {
        return null;
      }
    }

    const nextMeasure = song.measures[nextIdx];
    if (!nextMeasure) return null;

    const curParsed = this.theory.parseChordSymbol(curMeasure.chord);
    const nextParsed = this.theory.parseChordSymbol(nextMeasure.chord);
    if (!nextParsed) return null;
    if (
      curParsed &&
      curParsed.root.pitchClass === nextParsed.root.pitchClass &&
      curParsed.chordId === nextParsed.chordId
    ) {
      return null;
    }

    const shift = this.displaySemitoneShift();
    const root = shift ? this.theory.transposeNote(nextParsed.root, shift) : nextParsed.root;
    return { root, chordId: nextParsed.chordId };
  });

  constructor() {
    // Garantit que le manche, le piano et le diagramme d'accord reflètent TOUJOURS la mesure active (+ Transposition / Capo)
    effect(() => {
      const song = this.activeSong();
      const idx = this.currentMeasureIdx();
      const ctx = this.effectiveContext();
      const displayShift = this.displaySemitoneShift();
      const capo = this.effectiveCapo();
      const override = this.manualScaleOverride();
      const preview = this.nextChordPreview();
      const measure = song?.measures[idx];
      if (!measure) return;

      const rawKeyRoot = this.theory.parseRootString(ctx.keyRootStr);
      const defaultKeyRoot = displayShift ? this.theory.transposeNote(rawKeyRoot, displayShift) : rawKeyRoot;
      const keyRoot = override ? override.root : defaultKeyRoot;
      const scaleId = override ? override.scaleId : ctx.scaleId;

      const parsedChord = this.theory.parseChordSymbol(measure.chord);
      const rawChordRoot = parsedChord ? parsedChord.root : rawKeyRoot;
      const chordRoot = displayShift ? this.theory.transposeNote(rawChordRoot, displayShift) : rawChordRoot;
      const chordId = parsedChord ? parsedChord.chordId : 'maj';
      const chordBass = parsedChord?.bass
        ? (displayShift ? this.theory.transposeNote(parsedChord.bass, displayShift) : parsedChord.bass)
        : null;

      this.songStore.syncActiveSongState({
        keyRoot,
        scaleId,
        chordRoot,
        chordId,
        chordBass,
        capoFret: capo,
        previewChord: preview
      });
    });
  }

  applySuggestedScale(sc: ProgressionScaleMatch): void {
    const cur = this.manualScaleOverride();
    if (cur && cur.root.pitchClass === sc.root.pitchClass && cur.scaleId === sc.scaleId) {
      this.songStore.setManualScaleOverride(null);
    } else {
      this.songStore.setManualScaleOverride({ root: sc.root, scaleId: sc.scaleId });
    }
  }

  ngOnInit(): void {
    const loaded = this.storage.loadSongs();
    this.songs.set(loaded);
    const requested = this.initialSongId();
    if (requested && loaded.some(s => s.id === requested)) {
      this.songStore.clearPendingSongId();
      this.selectSong(requested);
      return;
    }
    const persistedId = this.selectedSongId();
    if (persistedId && loaded.some(s => s.id === persistedId)) {
      this.selectSong(persistedId, true);
    } else if (loaded.length > 0) {
      this.selectSong(loaded[0].id);
    }
  }

  ngOnDestroy(): void {
    this.pause();
    this.unloadAudioElement();
  }

  private classifySectionKind(title: string): SectionKind {
    const lower = title.toLowerCase();
    if (lower.includes('intro')) return 'intro';
    if (lower.includes('outro') || lower.includes('fin') || lower.includes('coda')) return 'outro';
    if (lower.includes('pré-refrain') || lower.includes('pre-refrain') || lower.includes('pre-chorus')) return 'prechorus';
    if (lower.includes('refrain') || lower.includes('chorus')) return 'chorus';
    if (lower.includes('pont') || lower.includes('bridge') || lower.includes('solo') || lower.includes('modulation') || lower.includes('turnaround') || lower.includes('interlude')) return 'bridge';
    if (lower.includes('couplet') || lower.includes('verse') || lower.startsWith('partie') || lower.startsWith('a ')) return 'verse';
    return 'default';
  }

  selectSong(id: string, preservePersistedState = false): void {
    if (preservePersistedState) {
      this.pause();
      this.songStore.setSelectedSongId(id);
    } else {
      this.stop();
      this.songStore.resetForSongSelection(id);
    }
    this.currentBeat.set(0);
    this.editingMeasureIdx.set(null);
    this.collapsedSections.set(new Set());
    this.loopedSectionIdx.set(null);
    this.showMp3Calibration.set(false);
    this.showKeyEditor.set(false);
    this.importError.set('');
    this.syncQuickTextFromSong();

    const song = this.activeSong();
    if (song) {
      this.initialSongBpm.set(song.audioOriginalBpm || song.bpm);
      if (this.currentMeasureIdx() >= song.measures.length) {
        this.songStore.setCurrentMeasureIdx(0);
      }
    }

    if (song?.audioTrackId) {
      if (!song.audioOriginalBpm) {
        song.audioOriginalBpm = song.bpm;
        this.storage.saveSongs(this.songs());
      }
      this.accompanimentEnabled = false;
      this.metronomeEnabled = false;
      this.audioPlaybackRate.set(this.computeAudioRate(song));
      void this.loadAudioForSong(song);
    } else {
      this.unloadAudioElement();
      this.audioPlaybackRate.set(1);
      this.accompanimentEnabled = true;
      this.metronomeEnabled = true;
    }

    this.emitMeasureState(this.currentMeasureIdx(), false);
  }

  private computeAudioRate(song: Song): number {
    const nativeBpm = Math.max(40, song.audioOriginalBpm || song.bpm || 120);
    const targetBpm = Math.max(40, song.bpm || Math.round(nativeBpm));
    if (targetBpm === Math.round(nativeBpm)) return 1;
    const rawRate = targetBpm / nativeBpm;
    return Math.round(Math.max(0.4, Math.min(2.0, rawRate)) * 100) / 100;
  }

  private applyAudioPlaybackRate(): void {
    const song = this.activeSong();
    if (!song) return;
    const rate = this.computeAudioRate(song);
    this.audioPlaybackRate.set(rate);
    if (this.audioEl) {
      this.audioEl.preservesPitch = true;
      this.audioEl.playbackRate = rate;
    }
  }

  private async loadAudioForSong(song: Song): Promise<void> {
    this.unloadAudioElement();
    if (!song.audioTrackId) return;

    try {
      const stored = await this.audioStorage.getAudio(song.audioTrackId);
      if (this.selectedSongId() !== song.id) return;
      if (!stored) {
        this.importError.set(this.i18n.t('player.errAudioMissing'));
        return;
      }

      const url = URL.createObjectURL(stored.blob);
      const audio = new Audio(url);
      audio.preload = 'auto';
      audio.volume = 1;
      audio.preservesPitch = true;
      audio.playbackRate = this.computeAudioRate(song);

      // Pitch-shifter Web Audio temps réel (bypass exact à 0 demi-ton)
      const shifter = new AudioPitchShifter(audio, this.audioVolume);
      shifter.setSemitones(this.transposeSemitones());
      this.pitchShifter = shifter;

      audio.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          this.audioDuration.set(audio.duration);
        }
      });

      audio.addEventListener('ended', () => {
        if (!this.isPlaying()) return;
        const loopSecIdx = this.loopedSectionIdx();
        if (loopSecIdx !== null) {
          const sec = this.songSections()[loopSecIdx];
          if (sec) {
            const startSec = this.getMeasureStartSeconds(sec.startIdx);
            this.lastLoopSeekMs = performance.now();
            audio.currentTime = startSec;
            this.audioCurrentTime.set(startSec);
            this.songStore.setCurrentMeasureIdx(sec.startIdx);
            this.currentBeat.set(0);
            this.lastSyncedMeasure = -1;
            this.lastSyncedBeat = -1;
            void audio.play();
            return;
          }
        }
        if (this.loopEnabled) {
          this.lastLoopSeekMs = performance.now();
          audio.currentTime = 0;
          this.audioCurrentTime.set(0);
          this.songStore.setCurrentMeasureIdx(0);
          this.currentBeat.set(0);
          this.lastSyncedMeasure = -1;
          this.lastSyncedBeat = -1;
          void audio.play();
        } else {
          this.stop();
        }
      });

      this.currentAudioUrl = url;
      this.audioEl = audio;
      this.audioCurrentTime.set(0);
      this.audioDuration.set(song.audioDuration || 0);
      this.hasAudioLoaded.set(true);
    } catch {
      this.importError.set(this.i18n.t('player.errAudioLoad'));
    }
  }

  private stopAudioSyncTimers(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.audioSyncIntervalId !== null) {
      clearInterval(this.audioSyncIntervalId);
      this.audioSyncIntervalId = null;
    }
  }

  private unloadAudioElement(): void {
    this.stopAudioSyncTimers();
    if (this.pitchShifter) {
      this.pitchShifter.dispose();
      this.pitchShifter = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.currentAudioUrl) {
      URL.revokeObjectURL(this.currentAudioUrl);
      this.currentAudioUrl = null;
    }
    this.hasAudioLoaded.set(false);
    this.audioCurrentTime.set(0);
    this.audioDuration.set(0);
    this.lastSyncedMeasure = -1;
    this.lastSyncedBeat = -1;
  }

  // --- Éditeur simple de structure ---
  splitSectionAtCurrent(): void {
    const song = this.activeSong();
    const idx = this.currentMeasureIdx();
    const measure = song?.measures[idx];
    if (!measure) return;
    if (measure.section === undefined) {
      measure.section = idx === 0 ? 'Intro' : this.i18n.t('player.newSectionDefault');
      this.saveChanges();
    }
  }

  renameSection(startIdx: number, newName: string): void {
    const song = this.activeSong();
    const m = song?.measures[startIdx];
    if (!m) return;
    m.section = newName;
    this.saveChanges();
  }

  finalizeSectionName(startIdx: number): void {
    const song = this.activeSong();
    const m = song?.measures[startIdx];
    if (!m) return;
    if (!m.section?.trim()) {
      m.section = startIdx === 0 ? this.i18n.t('player.gridDefault') : 'Section';
      this.saveChanges();
    }
  }

  shiftSectionStart(sectionIndex: number, delta: -1 | 1): void {
    const sections = this.songSections();
    const sec = sections[sectionIndex];
    const prev = sections[sectionIndex - 1];
    const song = this.activeSong();
    if (!sec || !prev || !song) return;

    const newStart = sec.startIdx + delta;
    if (newStart <= prev.startIdx || newStart > sec.endIdx) return;

    const name = song.measures[sec.startIdx].section || sec.title;
    delete song.measures[sec.startIdx].section;
    song.measures[newStart].section = name;
    this.saveChanges();
  }

  mergeSectionWithPrevious(sectionIndex: number): void {
    if (sectionIndex <= 0) return;
    const sec = this.songSections()[sectionIndex];
    const song = this.activeSong();
    if (!sec || !song) return;
    delete song.measures[sec.startIdx].section;
    const looped = this.loopedSectionIdx();
    if (looped !== null) {
      if (looped === sectionIndex) this.loopedSectionIdx.set(null);
      else if (looped > sectionIndex) this.loopedSectionIdx.set(looped - 1);
    }
    this.saveChanges();
  }

  jumpToSection(sectionIndex: number): void {
    const sec = this.songSections()[sectionIndex];
    if (!sec) return;
    if (this.collapsedSections().has(sectionIndex)) {
      this.toggleSectionCollapse(sectionIndex);
    }
    this.jumpToMeasure(sec.startIdx);
    this.scrollMeasureIntoView(sec.startIdx);
  }

  toggleSectionCollapse(sectionIndex: number): void {
    this.collapsedSections.update(prev => {
      const next = new Set(prev);
      if (next.has(sectionIndex)) next.delete(sectionIndex);
      else next.add(sectionIndex);
      return next;
    });
  }

  toggleLoopSection(sectionIndex: number): void {
    if (this.loopedSectionIdx() === sectionIndex) {
      this.loopedSectionIdx.set(null);
    } else {
      this.loopedSectionIdx.set(sectionIndex);
      const sec = this.songSections()[sectionIndex];
      if (sec) {
        const cur = this.currentMeasureIdx();
        if (cur < sec.startIdx || cur > sec.endIdx) {
          this.jumpToMeasure(sec.startIdx);
        }
      }
    }
  }

  jumpToMeasure(index: number): void {
    this.songStore.setCurrentMeasureIdx(index);
    this.currentBeat.set(0);

    if (this.audioEl && this.hasAudioLoaded()) {
      const targetSec = this.getMeasureStartSeconds(index);
      const maxTime = this.audioEl.duration || this.audioDuration() || targetSec;
      this.audioEl.currentTime = Math.max(0, Math.min(maxTime, targetSec));
      this.audioCurrentTime.set(this.audioEl.currentTime);
      this.lastSyncedMeasure = index;
      this.lastSyncedBeat = 0;
    }

    this.emitMeasureState(index, this.accompanimentEnabled && !this.hasAudioLoaded());
  }

  togglePlay(): void {
    if (this.isPlaying()) {
      this.pause();
    } else {
      this.play();
    }
  }

  play(): void {
    const song = this.activeSong();
    if (!song || song.measures.length === 0) return;

    // Si une section est bouclée et qu'on est hors de la section, démarre au début de celle-ci
    const loopSecIdx = this.loopedSectionIdx();
    if (loopSecIdx !== null) {
      const sec = this.songSections()[loopSecIdx];
      if (sec) {
        const cur = this.currentMeasureIdx();
        if (cur < sec.startIdx || cur > sec.endIdx) {
          this.jumpToMeasure(sec.startIdx);
        }
      }
    }

    if (this.audioEl && this.hasAudioLoaded()) {
      this.isPlaying.set(true);
      this.pitchShifter?.resume();
      this.pitchShifter?.setVolume(this.audioVolume);
      this.pitchShifter?.setSemitones(this.transposeSemitones());
      this.applyAudioPlaybackRate();
      this.lastSyncedMeasure = -1;
      this.lastSyncedBeat = -1;
      void this.audioEl.play().catch(() => {
        this.isPlaying.set(false);
        this.importError.set(this.i18n.t('player.errPlaybackBlocked'));
      });
      this.startAudioSyncLoop();
      return;
    }

    this.isPlaying.set(true);
    this.currentBeat.set(0);
    this.lastBeatTimeMs = performance.now();
    this.triggerBeat();
    this.scheduleNextBeat();
  }

  private scheduleNextBeat(customDelayMs?: number): void {
    if (this.beatTimeoutId) {
      clearTimeout(this.beatTimeoutId);
      this.beatTimeoutId = null;
    }
    if (!this.isPlaying() || this.hasAudioLoaded()) return;

    const song = this.activeSong();
    const beatMs = (60 / Math.max(40, Math.min(240, song?.bpm || 120))) * 1000;
    const delay = customDelayMs !== undefined ? Math.max(15, customDelayMs) : beatMs;

    this.beatTimeoutId = setTimeout(() => {
      if (!this.isPlaying()) return;
      this.lastBeatTimeMs = performance.now();
      this.advanceBeat();
      if (this.isPlaying()) {
        this.scheduleNextBeat();
      }
    }, delay);
  }

  pause(): void {
    this.isPlaying.set(false);
    if (this.beatTimeoutId) {
      clearTimeout(this.beatTimeoutId);
      this.beatTimeoutId = null;
    }
    this.stopAudioSyncTimers();
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  stop(): void {
    this.pause();
    const loopSecIdx = this.loopedSectionIdx();
    const startIdx = loopSecIdx !== null ? (this.songSections()[loopSecIdx]?.startIdx ?? 0) : 0;
    this.songStore.setCurrentMeasureIdx(startIdx);
    this.currentBeat.set(0);
    this.lastSyncedMeasure = -1;
    this.lastSyncedBeat = -1;
    if (this.audioEl) {
      const targetSec = startIdx > 0 ? this.getMeasureStartSeconds(startIdx) : 0;
      this.audioEl.currentTime = targetSec;
      this.audioCurrentTime.set(targetSec);
    }
  }

  private pollAudioSync(): void {
    if (!this.isPlaying() || !this.audioEl) return;
    // Ne jamais interrompre un seek MP3 en cours
    if (this.audioEl.seeking) return;

    const nowMs = performance.now();
    let t = this.audioEl.currentTime;

    const loopSecIdx = this.loopedSectionIdx();
    if (loopSecIdx !== null) {
      const sec = this.songSections()[loopSecIdx];
      if (sec) {
        const startSec = this.getMeasureStartSeconds(sec.startIdx);
        const rawEndSec = this.getMeasureStartSeconds(sec.endIdx + 1);
        const dur = Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
          ? this.audioEl.duration
          : (this.audioDuration() || rawEndSec);
        const effectiveEnd = Math.min(rawEndSec, Math.max(startSec + 0.25, dur - 0.06));

        // Cooldown de 220ms après un rebouclage pour laisser le décodeur MP3 repartir proprement
        if (t >= effectiveEnd && nowMs - this.lastLoopSeekMs > 220) {
          this.lastLoopSeekMs = nowMs;
          this.audioEl.currentTime = startSec;
          if (this.audioEl.paused) {
            void this.audioEl.play();
          }
          t = startSec;
          this.lastSyncedMeasure = -1;
          this.lastSyncedBeat = -1;
        }
      }
    }

    this.audioCurrentTime.set(t);
    this.syncMeasureFromTime(t, true);
  }

  private startAudioSyncLoop(): void {
    this.stopAudioSyncTimers();
    const tick = () => {
      if (!this.isPlaying() || !this.audioEl) return;
      this.pollAudioSync();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
    // Double sécurité (40ms) pour continuer à boucler même si la fenêtre perd le focus
    this.audioSyncIntervalId = setInterval(() => this.pollAudioSync(), 40);
  }

  private getAudioTimelineBpm(song: Song): number {
    return Math.max(40, Math.min(240, song.audioOriginalBpm || song.bpm || 120));
  }

  private getTrackedOffsetDelta(song: Song): number {
    const base = song.audioBaseOffsetSec ?? song.measures[0]?.startSec ?? 0;
    return (song.audioOffsetSec ?? base) - base;
  }

  private syncMeasureFromTime(timeSec: number, triggerAudioCues: boolean): void {
    const song = this.activeSong();
    if (!song || song.measures.length === 0) return;

    const offset = song.audioOffsetSec ?? 0;
    let measureIdx = song.measures.length - 1;
    let beatInMeasure = 0;

    if (song.measures[0]?.startSec !== undefined) {
      const delta = this.getTrackedOffsetDelta(song);
      const t = timeSec - delta;
      for (let i = 0; i < song.measures.length; i++) {
        const m = song.measures[i];
        const mBeats = m.beats || song.timeSignature || 4;
        const mStart = m.startSec ?? 0;
        const mEnd = m.endSec ?? song.measures[i + 1]?.startSec ?? (mStart + (60 / this.getAudioTimelineBpm(song)) * mBeats);
        if (t < mEnd || i === song.measures.length - 1) {
          measureIdx = i;
          const progress = Math.max(0, (t - mStart) / Math.max(0.05, mEnd - mStart));
          beatInMeasure = Math.min(mBeats - 1, Math.floor(progress * mBeats));
          break;
        }
      }
    } else {
      const nativeBpm = this.getAudioTimelineBpm(song);
      const beatSec = 60 / nativeBpm;
      const elapsedBeats = Math.max(0, (timeSec - offset) / beatSec);
      let accBeats = 0;

      for (let i = 0; i < song.measures.length; i++) {
        const mBeats = song.measures[i].beats || song.timeSignature || 4;
        if (elapsedBeats < accBeats + mBeats) {
          measureIdx = i;
          beatInMeasure = Math.floor(elapsedBeats - accBeats);
          break;
        }
        accBeats += mBeats;
      }
    }

    const measureChanged = measureIdx !== this.lastSyncedMeasure;
    const beatChanged = beatInMeasure !== this.lastSyncedBeat || measureChanged;

    if (measureChanged) {
      this.songStore.setCurrentMeasureIdx(measureIdx);
      this.lastSyncedMeasure = measureIdx;
      this.emitMeasureState(measureIdx, triggerAudioCues && this.accompanimentEnabled);
      this.scrollMeasureIntoView(measureIdx);
    }

    if (beatChanged) {
      this.currentBeat.set(beatInMeasure);
      this.lastSyncedBeat = beatInMeasure;
      if (triggerAudioCues && this.metronomeEnabled && timeSec >= offset) {
        this.audio.playMetronomeClick(beatInMeasure === 0);
      }
    }
  }

  private getMeasureStartSeconds(index: number): number {
    const song = this.activeSong();
    if (!song || song.measures.length === 0) return 0;

    if (song.measures[0]?.startSec !== undefined) {
      const delta = this.getTrackedOffsetDelta(song);
      if (index < song.measures.length) {
        const start = song.measures[index].startSec;
        if (start !== undefined) return Math.max(0, start + delta);
      } else {
        const last = song.measures[song.measures.length - 1];
        const end = last.endSec ?? song.audioDuration ?? (last.startSec ?? 0);
        return Math.max(0, end + delta);
      }
    }

    const nativeBpm = this.getAudioTimelineBpm(song);
    const beatSec = 60 / nativeBpm;
    let beatsBefore = 0;
    for (let i = 0; i < index && i < song.measures.length; i++) {
      beatsBefore += song.measures[i].beats || song.timeSignature || 4;
    }
    return (song.audioOffsetSec ?? 0) + beatsBefore * beatSec;
  }

  private scrollMeasureIntoView(index: number): void {
    const container = this.sectionsContainer()?.nativeElement;
    if (!container) return;
    const card = container.querySelector(`[data-measure-idx="${index}"]`) as HTMLElement | null;
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }

  onAudioSeek(newTime: number): void {
    if (!this.audioEl) return;
    this.audioEl.currentTime = newTime;
    this.audioCurrentTime.set(newTime);
    this.lastSyncedMeasure = -1;
    this.lastSyncedBeat = -1;
    this.syncMeasureFromTime(newTime, false);
  }

  onVolumeChange(): void {
    if (this.pitchShifter) {
      this.pitchShifter.setVolume(this.audioVolume);
    } else if (this.audioEl) {
      this.audioEl.volume = this.audioVolume;
    }
  }

  adjustTranspose(delta: number): void {
    const next = Math.max(-12, Math.min(12, this.transposeSemitones() + delta));
    this.songStore.setTransposeSemitones(next);
    this.pitchShifter?.setSemitones(next);
  }

  resetTransposeAndCapo(): void {
    this.songStore.resetTransposeAndCapo();
    this.pitchShifter?.setSemitones(0);
  }

  setCapo(fret: number): void {
    this.songStore.setCapoFret(fret);
  }

  onSongKeyRootChange(newKeyRoot: string): void {
    const song = this.activeSong();
    if (!song || !newKeyRoot) return;
    song.defaultKeyRoot = newKeyRoot;
    if (song.measures[0] && song.measures[0].keyRoot) {
      song.measures[0].keyRoot = newKeyRoot;
    }
    this.saveChanges();
  }

  onSongScaleChange(newScaleId: string): void {
    const song = this.activeSong();
    if (!song || !newScaleId) return;
    song.defaultScaleId = newScaleId;
    if (song.measures[0] && song.measures[0].keyScaleId) {
      song.measures[0].keyScaleId = newScaleId;
    }
    this.saveChanges();
  }

  bakeTranspositionToChart(): void {
    const shift = this.transposeSemitones();
    const song = this.activeSong();
    if (!song || shift === 0 || song.audioTrackId) return;

    song.defaultKeyRoot = this.theory.transposeRootString(song.defaultKeyRoot, shift);
    for (const m of song.measures) {
      m.chord = this.theory.transposeChordSymbol(m.chord, shift);
      if (m.keyRoot) {
        m.keyRoot = this.theory.transposeRootString(m.keyRoot, shift);
      }
    }
    this.songStore.setTransposeSemitones(0);
    this.saveChanges();
  }

  setPlaybackRatePreset(rate: number): void {
    const song = this.activeSong();
    if (!song) return;
    const nativeBpm = this.getAudioTimelineBpm(song);
    this.onBpmChange(Math.round(nativeBpm * rate));
  }

  resetToDefaultBpm(): void {
    this.onBpmChange(this.defaultBpm());
  }

  formatTime(sec: number): string {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  onBpmChange(rawValue?: number): void {
    const song = this.activeSong();
    if (!song) return;

    const candidate = rawValue !== undefined ? Number(rawValue) : Number(song.bpm);
    const clamped = Math.max(40, Math.min(240, Math.round(candidate || 120)));
    song.bpm = clamped;
    this.songs.update(list => [...list]);
    this.storage.saveSongs(this.songs());

    if (this.hasAudioLoaded()) {
      this.applyAudioPlaybackRate();
    } else if (this.isPlaying()) {
      const newBeatMs = (60 / clamped) * 1000;
      const elapsed = performance.now() - this.lastBeatTimeMs;
      const remaining = Math.max(15, newBeatMs - elapsed);
      this.scheduleNextBeat(remaining);
    }
  }

  onOffsetChange(): void {
    const song = this.activeSong();
    if (!song) return;
    song.audioOffsetSec = Math.max(0, Math.round((Number(song.audioOffsetSec) || 0) * 100) / 100);
    this.saveChanges();
    if (this.audioEl && this.hasAudioLoaded()) {
      this.lastSyncedMeasure = -1;
      this.syncMeasureFromTime(this.audioEl.currentTime, false);
    }
  }

  nudgeOffsetBeats(deltaBeats: number): void {
    const song = this.activeSong();
    if (!song) return;
    const beatSec = 60 / this.getAudioTimelineBpm(song);
    const current = Number(song.audioOffsetSec) || 0;
    song.audioOffsetSec = Math.max(0, Math.round((current + deltaBeats * beatSec) * 100) / 100);
    this.onOffsetChange();
  }

  setOffsetToCurrentTime(): void {
    const song = this.activeSong();
    if (!song || !this.hasAudioLoaded()) return;
    const t = this.audioEl ? this.audioEl.currentTime : this.audioCurrentTime();
    song.audioOffsetSec = Math.max(0, Math.round(t * 100) / 100);
    this.onOffsetChange();
  }

  async importMp3(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    await this.importMp3File(file);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.isAnalyzing()) {
      this.isDraggingFile.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFile.set(false);
  }

  async onDropFile(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.isDraggingFile.set(false);
    if (this.isAnalyzing()) return;
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;

    if (file.name.toLowerCase().endsWith('.json')) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Song | Song[];
        const incoming = Array.isArray(parsed) ? parsed : [parsed];
        const valid = incoming.filter(s => s && typeof s.title === 'string' && Array.isArray(s.measures) && s.measures.length > 0);
        if (valid.length === 0) {
          this.importError.set(this.i18n.t('player.errJsonInvalid'));
          return;
        }
        const merged = [...valid, ...this.songs()];
        this.songs.set(merged);
        this.storage.saveSongs(merged);
        this.selectSong(valid[0].id);
      } catch {
        this.importError.set(this.i18n.t('player.errJsonInvalid'));
      }
      return;
    }

    await this.importMp3File(file);
  }

  openYoutubeModal(): void {
    this.youtubeError.set('');
    this.showYoutubeImport.set(true);
  }

  closeYoutubeModal(): void {
    if (this.isAnalyzing()) return;
    this.showYoutubeImport.set(false);
    this.youtubeError.set('');
  }

  async importFromYoutube(): Promise<void> {
    const url = this.youtubeUrl().trim();
    const videoId = this.parsedYoutubeId();
    if (!videoId) {
      this.youtubeError.set(this.i18n.t('yt.errInvalidUrl'));
      return;
    }

    this.stop();
    this.importError.set('');
    this.youtubeError.set('');
    this.isAnalyzing.set(true);
    this.analysisStatus.set(this.i18n.t('yt.convertingStatus'));

    try {
      if (this.isTauri) {
        const tauri = (window as unknown as {
          __TAURI_INTERNALS__?: {
            invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
          };
        }).__TAURI_INTERNALS__;
        if (!tauri) throw new Error('Tauri bridge unavailable');

        const res = await tauri.invoke<{
          title: string;
          fileName: string;
          base64Mp3: string;
        }>('download_youtube_mp3', { url });

        const binaryStr = atob(res.base64Mp3);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        const mp3File = new File([bytes], res.fileName, { type: 'audio/mpeg' });
        await this.importMp3File(mp3File, res.title);
        this.showYoutubeImport.set(false);
        this.youtubeUrl.set('');
        return;
      }

      // Navigateur local (`npm start`) : conversion via le serveur local `/api/youtube-mp3`
      const fetched = await this.fetchYoutubeAudioFromLocalApi(url);
      await this.importMp3File(fetched.file, fetched.title);
      this.showYoutubeImport.set(false);
      this.youtubeUrl.set('');
    } catch (err) {
      const msg = String(err ?? '');
      if (msg.includes('MISSING_YT_DLP') || msg.includes('MISSING_FFMPEG')) {
        this.youtubeError.set(this.i18n.t('yt.errToolsMissing'));
      } else if (msg.includes('INVALID_URL')) {
        this.youtubeError.set(this.i18n.t('yt.errInvalidUrl'));
      } else if (msg.includes('LOCAL_API_UNAVAILABLE')) {
        this.youtubeError.set(this.i18n.t('yt.errBrowserUnavailable'));
      } else {
        this.youtubeError.set(this.i18n.t('yt.errConvert'));
      }
      this.isAnalyzing.set(false);
      this.analysisStatus.set('');
    }
  }

  private async fetchYoutubeAudioFromLocalApi(url: string): Promise<{ file: File; title: string }> {
    const host = window.location.hostname;
    const isLocalHost = host === 'localhost' || host === '127.0.0.1' || host === '::1';
    if (!isLocalHost) {
      throw new Error('LOCAL_API_UNAVAILABLE');
    }

    const endpoints = ['/api/youtube-mp3', 'http://127.0.0.1:3847/api/youtube-mp3'];
    let lastError: Error | null = null;

    for (const endpoint of endpoints) {
      let res: Response;
      try {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url })
        });
      } catch {
        lastError = new Error('LOCAL_API_UNAVAILABLE');
        continue;
      }

      if (res.status === 404 || res.status === 502 || res.status === 504) {
        lastError = new Error('LOCAL_API_UNAVAILABLE');
        continue;
      }

      if (!res.ok) {
        let code = 'CONVERT_FAILED';
        try {
          const payload = (await res.json()) as { code?: string };
          if (payload?.code) code = payload.code;
        } catch {
          // ignore parse failure
        }
        throw new Error(code);
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('audio')) {
        lastError = new Error('LOCAL_API_UNAVAILABLE');
        continue;
      }

      const blob = await res.blob();
      if (blob.size < 1024) {
        throw new Error('CONVERT_FAILED');
      }

      const rawHeaderTitle = res.headers.get('X-Track-Title');
      let title = 'YouTube Audio';
      if (rawHeaderTitle) {
        try {
          title = decodeURIComponent(rawHeaderTitle).trim() || 'YouTube Audio';
        } catch {
          title = rawHeaderTitle.trim() || 'YouTube Audio';
        }
      }

      const file = new File([blob], `${title}.mp3`, { type: 'audio/mpeg' });
      return { file, title };
    }

    throw lastError ?? new Error('LOCAL_API_UNAVAILABLE');
  }

  private async importMp3File(file: File, customTitle?: string): Promise<void> {
    this.stop();
    this.importError.set('');
    this.isAnalyzing.set(true);
    this.analysisStatus.set(`${this.i18n.t('player.loadingFile')} « ${file.name} »…`);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const analysis = await this.audioAnalysis.analyzeAudio(arrayBuffer, {
        beatsPerMeasure: 4,
        uiLang: this.i18n.lang(),
        onProgress: msg => this.analysisStatus.set(msg)
      });

      const id = `mp3-${Date.now()}`;
      const trackId = `track-${id}`;
      await this.audioStorage.saveAudio(trackId, file, file.name);

      const cleanTitle =
        customTitle?.trim() ||
        file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() ||
        'MP3';
      const newSong: Song = {
        id,
        title: cleanTitle,
        artist: this.i18n.t('player.importedMp3Artist'),
        category: this.i18n.t('player.importedMp3Cat'),
        bpm: analysis.bpm,
        audioOriginalBpm: analysis.exactBpm,
        timeSignature: 4,
        defaultKeyRoot: analysis.keyRoot,
        defaultScaleId: analysis.scaleId,
        measures: analysis.measures,
        audioTrackId: trackId,
        audioFileName: file.name,
        audioDuration: analysis.duration,
        audioOffsetSec: analysis.offsetSec,
        audioBaseOffsetSec: analysis.offsetSec
      };

      this.songs.update(list => [newSong, ...list]);
      this.storage.saveSongs(this.songs());
      this.selectSong(id);
    } catch (err) {
      console.error('MP3 import error:', err);
      this.importError.set(this.i18n.t('player.errMp3Invalid'));
    } finally {
      this.isAnalyzing.set(false);
      this.analysisStatus.set('');
    }
  }

  async reanalyzeCurrentAudio(keepCurrentBpmAndOffset = true, keepCurrentKey = false): Promise<void> {
    const song = this.activeSong();
    if (!song?.audioTrackId) return;

    this.stop();
    this.importError.set('');
    this.isAnalyzing.set(true);
    this.analysisStatus.set(this.i18n.t('player.readingStorage'));

    try {
      const stored = await this.audioStorage.getAudio(song.audioTrackId);
      if (!stored) {
        this.importError.set(this.i18n.t('player.errAudioMissing'));
        return;
      }

      const arrayBuffer = await stored.blob.arrayBuffer();
      const analysis = await this.audioAnalysis.analyzeAudio(arrayBuffer, {
        fixedBpm: keepCurrentBpmAndOffset ? (song.audioOriginalBpm || song.bpm) : undefined,
        fixedOffsetSec: keepCurrentBpmAndOffset ? (song.audioOffsetSec ?? 0) : undefined,
        fixedKeyRoot: keepCurrentKey ? song.defaultKeyRoot : undefined,
        fixedScaleId: keepCurrentKey ? song.defaultScaleId : undefined,
        beatsPerMeasure: song.timeSignature || 4,
        uiLang: this.i18n.lang(),
        onProgress: msg => this.analysisStatus.set(msg)
      });

      song.bpm = analysis.bpm;
      song.audioOriginalBpm = analysis.exactBpm;
      song.audioOffsetSec = analysis.offsetSec;
      song.audioBaseOffsetSec = analysis.offsetSec;
      song.audioDuration = analysis.duration;
      song.defaultKeyRoot = analysis.keyRoot;
      song.defaultScaleId = analysis.scaleId;
      song.measures = analysis.measures;

      this.initialSongBpm.set(analysis.bpm);
      this.applyAudioPlaybackRate();
      this.songStore.setCurrentMeasureIdx(0);
      this.currentBeat.set(0);
      this.editingMeasureIdx.set(null);
      this.collapsedSections.set(new Set());
      this.loopedSectionIdx.set(null);
      this.saveChanges();
    } catch (err) {
      console.error('MP3 re-analysis error:', err);
      this.importError.set(this.i18n.t('player.errReanalyze'));
    } finally {
      this.isAnalyzing.set(false);
      this.analysisStatus.set('');
    }
  }

  async removeAudioFromCurrentSong(): Promise<void> {
    const song = this.activeSong();
    if (!song?.audioTrackId) return;
    this.stop();
    const trackId = song.audioTrackId;
    this.unloadAudioElement();
    delete song.audioTrackId;
    delete song.audioFileName;
    delete song.audioDuration;
    delete song.audioOffsetSec;
    delete song.audioBaseOffsetSec;
    delete song.audioOriginalBpm;
    await this.audioStorage.deleteAudio(trackId).catch(() => {});
    this.audioPlaybackRate.set(1);
    this.accompanimentEnabled = true;
    this.metronomeEnabled = true;
    this.showMp3Calibration.set(false);
    this.saveChanges();
  }

  // --- Gestion de la bibliothèque ---
  toggleFavorite(id: string): void {
    this.songs.update(list =>
      list.map(s => (s.id === id ? { ...s, favorite: !s.favorite } : s))
    );
    this.storage.saveSongs(this.songs());
  }

  moveSong(event: { id: string; direction: -1 | 1 }): void {
    this.songs.update(list => {
      const idx = list.findIndex(s => s.id === event.id);
      const target = idx + event.direction;
      if (idx < 0 || target < 0 || target >= list.length) return list;
      const copy = [...list];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
    this.storage.saveSongs(this.songs());
  }

  async duplicateSong(id: string): Promise<void> {
    const source = this.songs().find(s => s.id === id);
    if (!source) return;
    const newId = `song-${Date.now()}`;
    const clone: Song = structuredClone(source);
    clone.id = newId;
    clone.title = `${source.title} ${this.i18n.t('player.copySuffix')}`;
    clone.favorite = false;

    if (source.audioTrackId) {
      const stored = await this.audioStorage.getAudio(source.audioTrackId).catch(() => null);
      if (stored) {
        const newTrackId = `track-${newId}`;
        await this.audioStorage.saveAudio(newTrackId, stored.blob, stored.fileName).catch(() => {});
        clone.audioTrackId = newTrackId;
      } else {
        delete clone.audioTrackId;
      }
    }

    this.songs.update(list => [clone, ...list]);
    this.storage.saveSongs(this.songs());
  }

  updateSongMeta(event: { id: string; title: string; artist: string; category: string }): void {
    this.songs.update(list =>
      list.map(s =>
        s.id === event.id
          ? { ...s, title: event.title, artist: event.artist, category: event.category || undefined }
          : s
      )
    );
    this.storage.saveSongs(this.songs());
  }

  deleteSongById(id: string): void {
    const target = this.songs().find(s => s.id === id);
    if (target?.audioTrackId) {
      void this.audioStorage.deleteAudio(target.audioTrackId).catch(() => {});
    }
    const filtered = this.songs().filter(s => s.id !== id);
    this.songs.set(filtered);
    this.storage.saveSongs(filtered);

    if (filtered.length === 0) {
      this.stop();
      this.unloadAudioElement();
      this.songStore.resetForSongSelection('');
      this.currentBeat.set(0);
      this.showLibrary.set(false);
      return;
    }

    if (this.selectedSongId() === id) {
      this.selectSong(filtered[0].id);
    }
  }

  private advanceBeat(): void {
    const song = this.activeSong();
    const measureIdx = this.currentMeasureIdx();
    const measure = song.measures[measureIdx];
    const beatsInMeasure = measure?.beats || song.timeSignature || 4;
    const nextBeat = this.currentBeat() + 1;

    if (nextBeat >= beatsInMeasure) {
      this.currentBeat.set(0);

      const loopSecIdx = this.loopedSectionIdx();
      if (loopSecIdx !== null) {
        const sec = this.songSections()[loopSecIdx];
        if (sec && measureIdx >= sec.endIdx) {
          this.songStore.setCurrentMeasureIdx(sec.startIdx);
          this.scrollMeasureIntoView(sec.startIdx);
          this.triggerBeat();
          return;
        }
      }

      const nextMeasure = measureIdx + 1;
      if (nextMeasure >= song.measures.length) {
        if (this.loopEnabled) {
          this.songStore.setCurrentMeasureIdx(0);
          this.scrollMeasureIntoView(0);
        } else {
          this.stop();
          return;
        }
      } else {
        this.songStore.setCurrentMeasureIdx(nextMeasure);
        this.scrollMeasureIntoView(nextMeasure);
      }
    } else {
      this.currentBeat.set(nextBeat);
    }
    this.triggerBeat();
  }

  private triggerBeat(): void {
    const beat = this.currentBeat();
    if (this.metronomeEnabled) {
      this.audio.playMetronomeClick(beat === 0);
    }
    if (beat === 0) {
      this.emitMeasureState(this.currentMeasureIdx(), this.accompanimentEnabled);
    }
  }

  private emitMeasureState(index: number, playAudio: boolean): void {
    const measure = this.activeSong()?.measures[index];
    if (!measure) return;

    const ctx = this.effectiveContext();
    const keyRoot = this.theory.parseRootString(ctx.keyRootStr);
    const parsedChord = this.theory.parseChordSymbol(measure.chord);
    const chordRoot = parsedChord ? parsedChord.root : keyRoot;
    const chordId = parsedChord ? parsedChord.chordId : 'maj';
    const chordBass = parsedChord?.bass ?? null;

    this.songStore.syncActiveSongState({
      keyRoot,
      scaleId: ctx.scaleId,
      chordRoot,
      chordId,
      chordBass
    });

    if (playAudio) {
      // L'audio synthé joue toujours la hauteur sonore réelle (transposée, sans décalage Capo)
      const soundingRoot = this.transposeSemitones()
        ? this.theory.transposeNote(chordRoot, this.transposeSemitones())
        : chordRoot;
      const chordDef = this.theory.getChordById(chordId);
      const baseMidi = 48 + soundingRoot.pitchClass;
      const midiNotes = chordDef.intervals.map((i, idx) => baseMidi + i + (idx > 0 && i < 3 ? 12 : 0));
      this.audio.playChordStrum(midiNotes, 0.03, 1.4);
    }
  }

  formatMeasureChordParts(rawChord: string): { rootLabel: string; qualityLabel: string; separator: string } {
    const shift = this.displaySemitoneShift();
    const effective = shift ? this.theory.transposeChordSymbol(rawChord, shift) : rawChord;
    const parsed = this.theory.parseChordSymbol(effective);
    if (!parsed) return { rootLabel: effective, qualityLabel: '', separator: '' };
    return this.theory.formatChordParts(parsed.root, parsed.chordId, this.lang(), parsed.bass);
  }

  applyMeasureAlternative(measure: SongMeasure, chord: string, index: number): void {
    measure.chord = chord;
    this.saveChanges();
    if (this.currentMeasureIdx() === index) {
      this.emitMeasureState(index, false);
    }
  }

  getMeasureRoman(index: number): string {
    const song = this.activeSong();
    const measure = song?.measures[index];
    if (!song || !measure) return '';

    let keyRootStr = song.defaultKeyRoot;
    let scaleId = song.defaultScaleId;
    for (let i = 0; i <= index && i < song.measures.length; i++) {
      if (song.measures[i].keyRoot) keyRootStr = song.measures[i].keyRoot!;
      if (song.measures[i].keyScaleId) scaleId = song.measures[i].keyScaleId!;
    }

    const parsed = this.theory.parseChordSymbol(measure.chord);
    if (!parsed) return '';
    const keyRoot = this.theory.parseRootString(keyRootStr);
    return this.theory.getRomanDegree(parsed.root, parsed.chordId, keyRoot, scaleId);
  }

  formatKeyLabel(keyRootStr?: string, scaleId?: string): string {
    if (!keyRootStr && !scaleId) return '';
    const song = this.activeSong();
    const rawRoot = this.theory.parseRootString(keyRootStr || song.defaultKeyRoot);
    const shift = this.transposeSemitones();
    const r = shift ? this.theory.transposeNote(rawRoot, shift) : rawRoot;
    const s = this.theory.getScaleById(scaleId || song.defaultScaleId);
    return `${this.theory.formatNote(r, this.lang())} ${this.i18n.lang() === 'fr' ? s.nameFr : s.nameEn}`;
  }

  createNewSong(): void {
    const id = 'song-' + Date.now();
    const newSong: Song = {
      id,
      title: this.i18n.t('player.newSongTitle'),
      artist: this.i18n.t('player.newSongArtist'),
      category: this.i18n.t('player.newSongCat'),
      bpm: 100,
      timeSignature: 4,
      defaultKeyRoot: 'C',
      defaultScaleId: 'major',
      measures: [
        { id: 'm-' + Date.now() + '-1', chord: 'C', beats: 4, keyRoot: 'C', keyScaleId: 'major', section: 'Intro' },
        { id: 'm-' + Date.now() + '-2', chord: 'Am7', beats: 4 },
        { id: 'm-' + Date.now() + '-3', chord: 'Fmaj7', beats: 4 },
        { id: 'm-' + Date.now() + '-4', chord: 'G7', beats: 4 }
      ]
    };
    this.songs.update(list => [newSong, ...list]);
    this.storage.saveSongs(this.songs());
    this.selectSong(id);
    this.showQuickEditor.set(true);
  }

  addMeasure(afterIndex?: number): void {
    const song = this.activeSong();
    const insertPos = afterIndex !== undefined ? afterIndex + 1 : song.measures.length;
    const refMeasure = song.measures[Math.max(0, insertPos - 1)];
    song.measures.splice(insertPos, 0, {
      id: 'm-' + Date.now(),
      chord: refMeasure ? refMeasure.chord : 'C',
      beats: song.timeSignature || 4
    });
    this.saveChanges();
  }

  removeMeasure(index: number): void {
    const song = this.activeSong();
    if (song.measures.length <= 1) return;
    const removed = song.measures[index];
    song.measures.splice(index, 1);
    if (removed.section && song.measures[index] && !song.measures[index].section) {
      song.measures[index].section = removed.section;
    }
    if (this.editingMeasureIdx() === index) this.editingMeasureIdx.set(null);
    if (this.currentMeasureIdx() >= song.measures.length) {
      this.songStore.setCurrentMeasureIdx(song.measures.length - 1);
    }
    this.saveChanges();
  }

  onMeasureSectionEdit(measure: SongMeasure, value: string): void {
    const trimmed = value.trim();
    if (!trimmed) {
      delete measure.section;
    } else {
      measure.section = value;
    }
    this.saveChanges();
  }

  saveChanges(): void {
    const activeId = this.selectedSongId();
    // Clone immuable du morceau actif afin que activeSong() et songSections() recalculent toujours
    this.songs.update(list =>
      list.map(s =>
        s.id === activeId
          ? { ...s, measures: s.measures.map(m => ({ ...m })) }
          : s
      )
    );
    this.storage.saveSongs(this.songs());
    this.syncQuickTextFromSong();
  }

  syncQuickTextFromSong(): void {
    const song = this.activeSong();
    if (!song) return;

    const lines: string[] = [];
    let currentLineTokens: string[] = [];

    for (const m of song.measures) {
      if (m.section?.trim()) {
        if (currentLineTokens.length > 0) {
          lines.push(currentLineTokens.join(' | '));
          currentLineTokens = [];
        }
        lines.push(`# ${m.section.trim()}`);
      }
      const mod = m.keyRoot ? `[${m.keyRoot}:${m.keyScaleId || 'major'}] ` : '';
      currentLineTokens.push(`${mod}${m.chord}`);
    }
    if (currentLineTokens.length > 0) {
      lines.push(currentLineTokens.join(' | '));
    }

    this.quickText = lines.join('\n');
  }

  applyQuickText(): void {
    const rawLines = this.quickText.split(/\r?\n/);
    const song = this.activeSong();
    const measures: SongMeasure[] = [];
    let pendingSection: string | undefined;

    for (const rawLine of rawLines) {
      const line = rawLine.trim();
      if (!line) continue;

      if (line.startsWith('#')) {
        pendingSection = line.replace(/^#+\s*/, '').trim() || undefined;
        continue;
      }

      const tokens = line.split('|').map(t => t.trim()).filter(Boolean);
      for (const tok of tokens) {
        const modMatch = tok.match(/^\[([A-Ga-g#♯b♭]+|(?:Do|Ré|Re|Mi|Fa|Sol|La|Si)[#♯b♭]?):([a-z_]+)\]\s*(.+)$/i);
        const idx = measures.length;
        if (modMatch) {
          measures.push({
            id: `qm-${Date.now()}-${idx}`,
            keyRoot: modMatch[1],
            keyScaleId: modMatch[2],
            chord: modMatch[3].trim(),
            beats: song.timeSignature || 4,
            ...(pendingSection ? { section: pendingSection } : {})
          });
        } else {
          measures.push({
            id: `qm-${Date.now()}-${idx}`,
            chord: tok,
            beats: song.timeSignature || 4,
            ...(pendingSection ? { section: pendingSection } : {})
          });
        }
        pendingSection = undefined;
      }
    }

    if (measures.length === 0) return;

    song.measures = measures;
    this.songStore.setCurrentMeasureIdx(0);
    this.loopedSectionIdx.set(null);
    this.saveChanges();
  }

  exportJson(): void {
    const blob = new Blob([JSON.stringify(this.songs(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'guitare-neon-morceaux.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  importJson(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Song[];
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('Format JSON invalide');
        }
        this.songs.set(parsed);
        this.storage.saveSongs(parsed);
        this.selectSong(parsed[0].id);
        this.importError.set('');
      } catch {
        this.importError.set(this.i18n.t('player.errJson'));
      }
    };
    reader.readAsText(file);
    inputEl.value = '';
  }
}
