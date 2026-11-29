import { Component, OnDestroy, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NotationLang, NoteIdentity, Song } from '../../models/music.models';
import { MusicTheoryService, ProgressionPreset } from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { SongStorageService } from '../../services/song-storage.service';
import { I18nService } from '../../services/i18n.service';

interface GeneratedStep {
  root: NoteIdentity;
  chordId: string;
  roman: string;
  third: NoteIdentity | null;
  seventh: NoteIdentity | null;
}

@Component({
  selector: 'app-improv-progression',
  imports: [FormsModule],
  templateUrl: './improv-progression.component.html',
  styleUrl: './improv-progression.component.scss'
})
export class ImprovProgressionComponent implements OnDestroy {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  private readonly audio = inject(AudioEngineService);
  private readonly storage = inject(SongStorageService);

  readonly keyRoot = input.required<NoteIdentity>();
  readonly scaleId = input<string>('major');
  readonly lang = input<NotationLang>('FR');
  readonly guideTonesEnabled = input<boolean>(false);

  readonly guideTonesChange = output<boolean>();
  readonly chordFocus = output<{ root: NoteIdentity; chordId: string }>();
  readonly openInPlayer = output<string>();

  readonly selectedStyleId = signal<ProgressionPreset['styleId']>('jazz');
  readonly variantIdx = signal<number>(0);
  readonly bpm = signal<number>(112);
  readonly isPlaying = signal<boolean>(false);
  readonly activeStepIdx = signal<number>(0);

  bassEnabled = true;
  chordsEnabled = true;
  clickEnabled = true;

  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private beatCounter = 0;

  readonly currentPreset = computed<ProgressionPreset>(() =>
    this.theory.progressions.find(p => p.styleId === this.selectedStyleId()) ?? this.theory.progressions[0]
  );

  readonly currentVariant = computed(() => {
    const variants = this.currentPreset().variants;
    return variants[this.variantIdx() % variants.length];
  });

  readonly generatedSteps = computed<GeneratedStep[]>(() => {
    const key = this.keyRoot();
    const scaleId = this.scaleId();
    const preferFlats = key.accidental < 0 || [1, 3, 5, 8, 10].includes(key.pitchClass);
    return this.currentVariant().steps.map(step => {
      const root = this.theory.transposeNote(key, step.degreeSemitones, preferFlats);
      const roman = this.theory.getRomanDegree(root, step.chordId, key, scaleId);
      const { third, seventh } = this.theory.getGuideTonePitchClasses(root, step.chordId);
      return { root, chordId: step.chordId, roman, third, seventh };
    });
  });

  readonly currentStep = computed<GeneratedStep | null>(() =>
    this.generatedSteps()[this.activeStepIdx()] ?? this.generatedSteps()[0] ?? null
  );

  readonly nextStep = computed<GeneratedStep | null>(() => {
    const steps = this.generatedSteps();
    if (steps.length < 2) return null;
    return steps[(this.activeStepIdx() + 1) % steps.length];
  });

  ngOnDestroy(): void {
    this.stop();
  }

  selectStyle(styleId: ProgressionPreset['styleId']): void {
    this.stop();
    this.selectedStyleId.set(styleId);
    this.variantIdx.set(0);
    const preset = this.theory.progressions.find(p => p.styleId === styleId);
    if (preset) this.bpm.set(preset.bpm);
    this.focusStep(0, true);
  }

  nextVariant(): void {
    this.stop();
    this.variantIdx.update(v => (v + 1) % this.currentPreset().variants.length);
    this.focusStep(0, true);
  }

  focusStep(index: number, playAudio = true): void {
    const step = this.generatedSteps()[index];
    if (!step) return;
    this.activeStepIdx.set(index);
    this.chordFocus.emit({ root: step.root, chordId: step.chordId });
    if (playAudio) {
      this.strumStep(step);
    }
  }

  togglePlay(): void {
    if (this.isPlaying()) {
      this.stop();
    } else {
      this.start();
    }
  }

  private start(): void {
    const steps = this.generatedSteps();
    if (steps.length === 0) return;
    this.isPlaying.set(true);
    this.beatCounter = 0;
    this.playBeatAt(this.activeStepIdx(), 0);
    this.scheduleNext();
  }

  stop(): void {
    this.isPlaying.set(false);
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  private scheduleNext(): void {
    if (!this.isPlaying()) return;
    const beatMs = (60 / Math.max(50, Math.min(200, this.bpm()))) * 1000;
    this.timeoutId = setTimeout(() => {
      if (!this.isPlaying()) return;
      this.beatCounter = (this.beatCounter + 1) % 4;
      let stepIdx = this.activeStepIdx();
      if (this.beatCounter === 0) {
        stepIdx = (stepIdx + 1) % this.generatedSteps().length;
      }
      this.playBeatAt(stepIdx, this.beatCounter);
      this.scheduleNext();
    }, beatMs);
  }

  private playBeatAt(stepIdx: number, beat: number): void {
    const steps = this.generatedSteps();
    const step = steps[stepIdx];
    if (!step) return;

    const nextStep = steps[(stepIdx + 1) % steps.length];
    const beatSec = 60 / Math.max(50, Math.min(200, this.bpm()));

    if (beat === 0) {
      this.activeStepIdx.set(stepIdx);
      this.chordFocus.emit({ root: step.root, chordId: step.chordId });
      if (this.chordsEnabled) {
        this.strumStep(step);
      }
    }

    if (this.bassEnabled) {
      this.playStyleBassBeat(step, nextStep, beat, beatSec);
    }

    if (this.clickEnabled) {
      this.audio.playMetronomeClick(beat === 0);
    }
  }

  /**
   * Ligne de basse adaptée au style actif (walking jazz, bossa, blues, pop, neo-soul).
   */
  private playStyleBassBeat(step: GeneratedStep, nextStep: GeneratedStep, beat: number, beatSec: number): void {
    const def = this.theory.getChordById(step.chordId);
    // Registre grave bien audible (A1=33 à G#2=44)
    const rootMidi = 33 + ((step.root.pitchClass - 9 + 12) % 12);
    const nextRootMidi = 33 + ((nextStep.root.pitchClass - 9 + 12) % 12);
    const thirdInt = def.intervals[1] ?? 4;
    const fifthInt = def.intervals[2] ?? 7;
    const style = this.selectedStyleId();

    if (style === 'jazz') {
      // Walking bass sur les 4 temps avec note d'approche chromatique sur le temps 4
      let note = rootMidi;
      if (beat === 1) note = rootMidi + thirdInt;
      else if (beat === 2) note = rootMidi + fifthInt;
      else if (beat === 3) {
        const approach = nextRootMidi > rootMidi ? nextRootMidi - 1 : nextRootMidi + 1;
        note = approach;
      }
      this.audio.playBassNote(note, beatSec * 2.2, 0, beat === 0 ? 0.36 : 0.3);
    } else if (style === 'bossa') {
      // Basse Bossa : fondamentale (temps 1) + quinte grave (temps 3) + syncope douce avant temps 3
      if (beat === 0) {
        this.audio.playBassNote(rootMidi, beatSec * 2.6, 0, 0.36);
      } else if (beat === 1) {
        const lowFifth = rootMidi + fifthInt - 12 >= 28 ? rootMidi + fifthInt - 12 : rootMidi + fifthInt;
        this.audio.playBassNote(lowFifth, beatSec * 1.4, beatSec * 0.5, 0.26);
      } else if (beat === 2) {
        const lowFifth = rootMidi + fifthInt - 12 >= 28 ? rootMidi + fifthInt - 12 : rootMidi + fifthInt;
        this.audio.playBassNote(lowFifth, beatSec * 2.5, 0, 0.32);
      }
    } else if (style === 'blues') {
      // Basse Blues : R - 3 - 5 - 6 (ou b7)
      let note = rootMidi;
      if (beat === 1) note = rootMidi + thirdInt;
      else if (beat === 2) note = rootMidi + fifthInt;
      else if (beat === 3) note = rootMidi + 9;
      this.audio.playBassNote(note, beatSec * 2.1, 0, beat === 0 ? 0.36 : 0.3);
    } else if (style === 'neosoul') {
      // Basse Neo-Soul : fondamentale ample + relance douce en fin de mesure
      if (beat === 0) {
        this.audio.playBassNote(rootMidi, beatSec * 3.2, 0, 0.37);
      } else if (beat === 2) {
        this.audio.playBassNote(rootMidi + fifthInt, beatSec * 2.2, 0, 0.28);
      } else if (beat === 3) {
        const approach = nextRootMidi - 2 >= 28 ? nextRootMidi - 2 : nextRootMidi + 2;
        this.audio.playBassNote(approach, beatSec * 1.5, beatSec * 0.45, 0.26);
      }
    } else {
      // Pop : fondamentale solide temps 1 & 3 + quinte de passage temps 4
      if (beat === 0) {
        this.audio.playBassNote(rootMidi, beatSec * 2.8, 0, 0.36);
      } else if (beat === 2) {
        this.audio.playBassNote(rootMidi, beatSec * 2.2, 0, 0.31);
      } else if (beat === 3) {
        this.audio.playBassNote(rootMidi + fifthInt, beatSec * 1.8, 0, 0.27);
      }
    }
  }

  private strumStep(step: GeneratedStep): void {
    const def = this.theory.getChordById(step.chordId);
    const baseMidi = 48 + step.root.pitchClass;
    const notes = def.intervals.map((iv, idx) => baseMidi + iv + (idx > 0 && iv < 3 ? 12 : 0));
    this.audio.playChordStrum(notes, 0.035, 1.5);
  }

  formatGuideTones(step: GeneratedStep | null): string {
    if (!step) return '';
    const out: string[] = [];
    if (step.third) out.push(`${this.theory.formatNote(step.third, this.lang())} (3)`);
    if (step.seventh) out.push(`${this.theory.formatNote(step.seventh, this.lang())} (7)`);
    return out.join(' · ');
  }

  sendToSongPlayer(): void {
    const preset = this.currentPreset();
    const variant = this.currentVariant();
    const steps = this.generatedSteps();
    const now = Date.now();
    const songId = `improv-${now}`;
    const keyAscii = this.theory.formatNoteAscii(this.keyRoot());

    const newSong: Song = {
      id: songId,
      title: `${this.i18n.lang() === 'fr' ? preset.nameFr : preset.nameEn} (${this.theory.formatNote(this.keyRoot(), this.lang())})`,
      artist: this.i18n.lang() === 'fr' ? variant.labelFr : variant.labelEn,
      category: preset.nameEn,
      bpm: this.bpm(),
      timeSignature: 4,
      defaultKeyRoot: keyAscii,
      defaultScaleId: this.scaleId(),
      measures: steps.map((st, idx) => {
        const def = this.theory.getChordById(st.chordId);
        const suffixAscii = def.symbol.replace(/♭/g, 'b').replace(/♯/g, '#');
        return {
          id: `imp-${now}-${idx}`,
          chord: `${this.theory.formatNoteAscii(st.root)}${suffixAscii}`,
          beats: 4,
          ...(idx === 0 ? { keyRoot: keyAscii, keyScaleId: this.scaleId(), section: preset.nameEn } : {})
        };
      })
    };

    const existing = this.storage.loadSongs();
    this.storage.saveSongs([newSong, ...existing]);
    this.stop();
    this.openInPlayer.emit(songId);
  }
}
