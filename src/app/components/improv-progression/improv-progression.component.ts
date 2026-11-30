import { Component, OnDestroy, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NotationLang, NoteIdentity, Song } from '../../models/music.models';
import { MusicTheoryService, ProgressionPreset, ProgressionScaleMatch } from '../../services/music-theory.service';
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
  readonly voiceLeadingEnabled = input<boolean>(false);

  readonly guideTonesChange = output<boolean>();
  readonly voiceLeadingChange = output<boolean>();
  readonly chordFocus = output<{ root: NoteIdentity; chordId: string }>();
  readonly previewChordChange = output<{ root: NoteIdentity; chordId: string } | null>();
  readonly applyScale = output<{ root: NoteIdentity; scaleId: string }>();
  readonly openInPlayer = output<string>();

  readonly selectedStyleId = signal<ProgressionPreset['styleId']>('jazz');
  readonly variantIdx = signal<number>(0);
  readonly bpm = signal<number>(112);
  readonly isPlaying = signal<boolean>(false);
  readonly activeStepIdx = signal<number>(0);
  readonly showCompatibleScales = signal<boolean>(false);

  drumsEnabled = true;
  bassEnabled = true;
  chordsEnabled = true;
  clickEnabled = false;

  drumsVolume = 75;
  bassVolume = 50;
  chordsVolume = 85;
  clickVolume = 60;

  setTrackVolume(track: 'drums' | 'bass' | 'chords' | 'click', value: number): void {
    const v = Math.max(0, Math.min(100, Number(value)));
    if (track === 'drums') {
      this.drumsVolume = v;
      this.drumsEnabled = v > 0;
    } else if (track === 'bass') {
      this.bassVolume = v;
      this.bassEnabled = v > 0;
    } else if (track === 'chords') {
      this.chordsVolume = v;
      this.chordsEnabled = v > 0;
    } else {
      this.clickVolume = v;
      this.clickEnabled = v > 0;
    }
  }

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

  readonly compatibleScales = computed<ProgressionScaleMatch[]>(() =>
    this.theory.findCompatibleScalesForProgression(
      this.generatedSteps().map(s => ({ root: s.root, chordId: s.chordId })),
      6
    )
  );

  ngOnDestroy(): void {
    this.stop();
  }

  selectStyle(styleId: ProgressionPreset['styleId']): void {
    this.stop();
    this.selectedStyleId.set(styleId);
    this.variantIdx.set(0);
    const preset = this.theory.progressions.find(p => p.styleId === styleId);
    const firstVar = preset?.variants[0];
    if (preset) this.bpm.set(firstVar?.bpm ?? preset.bpm);
    this.focusStep(0, true);
  }

  selectVariant(index: number): void {
    const variants = this.currentPreset().variants;
    if (variants.length === 0) return;
    this.stop();
    const safeIdx = ((Number(index) % variants.length) + variants.length) % variants.length;
    this.variantIdx.set(safeIdx);
    const v = variants[safeIdx];
    this.bpm.set(v?.bpm ?? this.currentPreset().bpm);
    this.focusStep(0, true);
  }

  nextVariant(): void {
    const len = this.currentPreset().variants.length;
    this.selectVariant((this.variantIdx() + 1) % len);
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
    this.previewChordChange.emit(null);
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
      this.previewChordChange.emit(null);
    } else if (beat === 3 && nextStep && steps.length > 1) {
      // Prévisualisation du prochain accord 1 temps avant le changement
      this.previewChordChange.emit({ root: nextStep.root, chordId: nextStep.chordId });
    }

    if (this.chordsEnabled) {
      this.playStyleCompingBeat(step, beat, beatSec);
    }

    if (this.drumsEnabled) {
      this.audio.playStyleDrumBeat(this.selectedStyleId(), beat, beatSec, this.drumsVolume / 100);
    }

    if (this.bassEnabled) {
      this.playStyleBassBeat(step, nextStep, beat, beatSec);
    }

    if (this.clickEnabled) {
      this.audio.playMetronomeClick(beat === 0, this.clickVolume / 100);
    }
  }

  /**
   * Construit un voicing serré centré autour du registre médium (52–69 MIDI)
   * pour que l'accompagnement sonne naturel et fluide entre les accords.
   */
  private buildCompingVoicing(step: GeneratedStep): number[] {
    const def = this.theory.getChordById(step.chordId);
    const center = 60;
    const notes: number[] = [];
    for (const iv of def.intervals) {
      const pc = (step.root.pitchClass + iv) % 12;
      let midi = 48 + pc;
      while (midi < center - 7) midi += 12;
      while (midi > center + 9) midi -= 12;
      if (!notes.includes(midi)) notes.push(midi);
    }
    return notes.sort((a, b) => a - b);
  }

  /**
   * Comping rythmique adapté au style (Jazz, Bossa, Funk, Blues, Neo-Soul, Lo-Fi, Rock, Pop).
   */
  private playStyleCompingBeat(step: GeneratedStep, beat: number, beatSec: number): void {
    const volScale = this.chordsVolume / 100;
    if (volScale <= 0) return;
    const style = this.selectedStyleId();
    const notes = this.buildCompingVoicing(step);
    const half = beatSec * 0.5;
    const swing = beatSec * 0.66;
    const play = (dur: number, delay: number, baseVol: number) =>
      this.audio.playBackingChord(notes, style, dur, delay, baseVol * volScale);

    if (style === 'jazz') {
      if (beat === 0) {
        play(beatSec * 1.7, 0, 0.13);
      } else if (beat === 1) {
        play(beatSec * 0.85, swing, 0.092);
      }
    } else if (style === 'bossa') {
      if (beat === 0) {
        play(beatSec * 1.3, 0, 0.13);
      } else if (beat === 1) {
        play(beatSec * 0.9, half, 0.1);
      } else if (beat === 3) {
        play(beatSec * 0.75, 0, 0.095);
      }
    } else if (style === 'funk') {
      if (beat === 0) {
        play(beatSec * 0.42, 0, 0.13);
      } else if (beat === 1) {
        play(beatSec * 0.34, half, 0.105);
      } else if (beat === 3) {
        play(beatSec * 0.3, half, 0.095);
      }
    } else if (style === 'blues') {
      if (beat === 0) {
        play(beatSec * 1.3, 0, 0.13);
      } else if (beat === 1) {
        play(beatSec * 0.55, swing, 0.09);
      } else if (beat === 2) {
        play(beatSec * 1.2, 0, 0.105);
      }
    } else if (style === 'neosoul' || style === 'lofi') {
      if (beat === 0) {
        play(beatSec * 2.8, 0, 0.135);
      } else if (beat === 2) {
        play(beatSec * 1.4, beatSec * 0.54, 0.08);
      }
    } else if (style === 'rock') {
      if (beat === 0) {
        play(beatSec * 1.5, 0, 0.135);
      } else if (beat === 1) {
        play(beatSec * 0.7, half, 0.095);
      } else if (beat === 2) {
        play(beatSec * 1.4, 0, 0.115);
      }
    } else {
      // Pop
      if (beat === 0) {
        play(beatSec * 1.9, 0, 0.13);
      } else if (beat === 2) {
        play(beatSec * 1.6, 0, 0.1);
      }
    }
  }

  /**
   * Ligne de basse adaptée au style actif (walking jazz, bossa, blues, funk, pop, rock, neo-soul, lo-fi).
   */
  private playStyleBassBeat(step: GeneratedStep, nextStep: GeneratedStep, beat: number, beatSec: number): void {
    const volScale = (this.bassVolume / 100) * 0.68;
    if (volScale <= 0) return;
    const def = this.theory.getChordById(step.chordId);
    // Registre grave bien audible (A1=33 à G#2=44)
    const rootMidi = 33 + ((step.root.pitchClass - 9 + 12) % 12);
    const nextRootMidi = 33 + ((nextStep.root.pitchClass - 9 + 12) % 12);
    const thirdInt = def.intervals[1] ?? 4;
    const fifthInt = def.intervals[2] ?? 7;
    const style = this.selectedStyleId();
    const play = (midi: number, dur: number, delay: number, baseVol: number) =>
      this.audio.playBassNote(midi, dur, delay, baseVol * volScale);

    if (style === 'jazz') {
      let note = rootMidi;
      if (beat === 1) note = rootMidi + thirdInt;
      else if (beat === 2) note = rootMidi + fifthInt;
      else if (beat === 3) {
        const approach = nextRootMidi > rootMidi ? nextRootMidi - 1 : nextRootMidi + 1;
        note = approach;
      }
      play(note, beatSec * 2.2, 0, beat === 0 ? 0.34 : 0.28);
    } else if (style === 'bossa') {
      if (beat === 0) {
        play(rootMidi, beatSec * 2.6, 0, 0.34);
      } else if (beat === 1) {
        const lowFifth = rootMidi + fifthInt - 12 >= 28 ? rootMidi + fifthInt - 12 : rootMidi + fifthInt;
        play(lowFifth, beatSec * 1.4, beatSec * 0.5, 0.25);
      } else if (beat === 2) {
        const lowFifth = rootMidi + fifthInt - 12 >= 28 ? rootMidi + fifthInt - 12 : rootMidi + fifthInt;
        play(lowFifth, beatSec * 2.5, 0, 0.3);
      }
    } else if (style === 'blues') {
      let note = rootMidi;
      if (beat === 1) note = rootMidi + thirdInt;
      else if (beat === 2) note = rootMidi + fifthInt;
      else if (beat === 3) note = rootMidi + 9;
      play(note, beatSec * 2.1, 0, beat === 0 ? 0.34 : 0.28);
    } else if (style === 'funk') {
      // Basse Funk : fondamentale syncopée + octave + b7
      if (beat === 0) {
        play(rootMidi, beatSec * 0.85, 0, 0.36);
        play(rootMidi + 12, beatSec * 0.55, beatSec * 0.75, 0.25);
      } else if (beat === 1) {
        play(rootMidi + 10, beatSec * 0.65, beatSec * 0.5, 0.24);
      } else if (beat === 2) {
        play(rootMidi, beatSec * 0.9, beatSec * 0.5, 0.32);
      } else if (beat === 3) {
        play(rootMidi + fifthInt, beatSec * 0.7, beatSec * 0.5, 0.26);
      }
    } else if (style === 'rock') {
      // Basse Rock : pulse régulière fondamentale + relance quinte
      if (beat === 0 || beat === 2) {
        play(rootMidi, beatSec * 1.5, 0, 0.35);
        play(rootMidi, beatSec * 1.1, beatSec * 0.5, 0.26);
      } else if (beat === 3) {
        play(rootMidi + fifthInt, beatSec * 1.2, 0, 0.28);
      }
    } else if (style === 'lofi') {
      // Basse Lo-Fi : grave ample et minimaliste
      if (beat === 0) {
        play(rootMidi, beatSec * 3.4, 0, 0.34);
      } else if (beat === 2) {
        play(rootMidi + fifthInt, beatSec * 2.0, beatSec * 0.52, 0.24);
      }
    } else if (style === 'neosoul') {
      if (beat === 0) {
        play(rootMidi, beatSec * 3.2, 0, 0.35);
      } else if (beat === 2) {
        play(rootMidi + fifthInt, beatSec * 2.2, 0, 0.26);
      } else if (beat === 3) {
        const approach = nextRootMidi - 2 >= 28 ? nextRootMidi - 2 : nextRootMidi + 2;
        play(approach, beatSec * 1.5, beatSec * 0.45, 0.24);
      }
    } else {
      // Pop
      if (beat === 0) {
        play(rootMidi, beatSec * 2.8, 0, 0.34);
      } else if (beat === 2) {
        play(rootMidi, beatSec * 2.2, 0, 0.29);
      } else if (beat === 3) {
        play(rootMidi + fifthInt, beatSec * 1.8, 0, 0.25);
      }
    }
  }

  private strumStep(step: GeneratedStep): void {
    const notes = this.buildCompingVoicing(step);
    const vol = Math.max(0.06, 0.135 * (this.chordsVolume / 100));
    this.audio.playBackingChord(notes, this.selectedStyleId(), 1.65, 0, vol);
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
