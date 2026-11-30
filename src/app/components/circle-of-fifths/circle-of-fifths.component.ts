import { Component, OnDestroy, computed, inject, input, output, signal } from '@angular/core';
import { NotationLang, NoteIdentity, Song } from '../../models/music.models';
import { KeyHarmonyInfo, MusicTheoryService } from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { SongStorageService } from '../../services/song-storage.service';
import { I18nService } from '../../services/i18n.service';

interface WheelSlice {
  index: number;
  majorRoot: NoteIdentity;
  minorRoot: NoteIdentity;
  sigLabel: string;
  outerPath: string;
  innerPath: string;
  outerLabelX: number;
  outerLabelY: number;
  outerDegX: number;
  outerDegY: number;
  innerLabelX: number;
  innerLabelY: number;
  innerDegX: number;
  innerDegY: number;
  sigX: number;
  sigY: number;
  tritoneX: number;
  tritoneY: number;
}

type CircleTab = 'harmony' | 'guide' | 'practice';
type GuideDemoId = 'pop6' | 'fifths' | 'fourths' | 'modulate' | 'tritone';
type DrillDirection = 'jazz-chain' | 'fourths' | 'fifths';
type DrillChordType = 'maj' | 'm7' | '7' | 'ii-v-i';

interface TourStep {
  sliceIndex: number;
  root: NoteIdentity;
  chordId: string;
  label: string;
  keyRoot: NoteIdentity;
  scaleId: string;
  ring: 'major' | 'minor';
}

interface DemoStep {
  root: NoteIdentity;
  chordId: string;
  slice: number;
  ring: 'major' | 'minor';
}

@Component({
  selector: 'app-circle-of-fifths',
  templateUrl: './circle-of-fifths.component.html',
  styleUrl: './circle-of-fifths.component.scss'
})
export class CircleOfFifthsComponent implements OnDestroy {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  private readonly audio = inject(AudioEngineService);
  private readonly storage = inject(SongStorageService);

  readonly keyRoot = input.required<NoteIdentity>();
  readonly scaleId = input<string>('major');
  readonly activeChordRoot = input<NoteIdentity | null>(null);
  readonly lang = input<NotationLang>('FR');

  readonly keySelect = output<{ root: NoteIdentity; scaleId: string }>();
  readonly chordSelect = output<{ root: NoteIdentity; chordId: string }>();
  readonly previewChordChange = output<{ root: NoteIdentity; chordId: string } | null>();
  readonly openInPlayer = output<{ songId: string; enableVoiceLeading?: boolean }>();

  readonly activeTab = signal<CircleTab>('harmony');

  // --- Visual overlays on wheel ---
  readonly tritoneOverlayPinned = signal<boolean>(false);
  readonly tritoneHoverActive = signal<boolean>(false);

  // --- Demo playback state (Guide tab) ---
  readonly activeDemoId = signal<GuideDemoId | null>(null);
  readonly highlightedSlice = signal<number | null>(null);
  readonly highlightedRing = signal<'major' | 'minor' | null>(null);
  private demoTimers: ReturnType<typeof setTimeout>[] = [];

  // --- 12-Key Circle Tour state (Practice tab, frozen start from selected chord!) ---
  readonly drillDirection = signal<DrillDirection>('jazz-chain');
  readonly drillChordType = signal<DrillChordType>('ii-v-i');
  readonly drillBpm = signal<number>(80);
  readonly drillRunning = signal<boolean>(false);
  readonly drillStartPc = signal<number | null>(null);
  readonly drillStepIdx = signal<number>(0);
  readonly drillBeat = signal<number>(-1);
  private drillTimerId: ReturnType<typeof setInterval> | null = null;

  /** Pendant l'entraînement actif, on masque la fenêtre des 6 accords pour se focaliser sur Actuel + Suivant */
  readonly isDrillFocus = computed<boolean>(() =>
    this.activeTab() === 'practice' && (this.drillRunning() || this.drillStartPc() !== null)
  );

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

  /** Les 6 accords diatoniques principaux forment un bloc de 3 tranches adjacentes */
  readonly diatonicWindow = computed<{
    major: { degree: string; root: NoteIdentity; sliceIndex: number }[];
    minor: { degree: string; root: NoteIdentity; sliceIndex: number }[];
  }>(() => {
    const act = this.activeSliceIndex();
    const left = (act + 11) % 12;
    const right = (act + 1) % 12;
    return {
      major: [
        { degree: 'IV', root: this.theory.circleMajor[left], sliceIndex: left },
        { degree: 'I', root: this.theory.circleMajor[act], sliceIndex: act },
        { degree: 'V', root: this.theory.circleMajor[right], sliceIndex: right }
      ],
      minor: [
        { degree: 'ii', root: this.theory.circleMinor[left], sliceIndex: left },
        { degree: 'vi', root: this.theory.circleMinor[act], sliceIndex: act },
        { degree: 'iii', root: this.theory.circleMinor[right], sliceIndex: right }
      ]
    };
  });

  /** Tranche de l'accord actuellement sélectionné (pour ancrer le triton 180°) */
  readonly activeChordSliceIndex = computed<number>(() => {
    const chordR = this.activeChordRoot();
    if (!chordR) return this.activeSliceIndex();
    const idx = this.theory.circleMajor.findIndex(r => r.pitchClass === chordR.pitchClass);
    return idx >= 0 ? idx : this.activeSliceIndex();
  });

  /** Cadre SVG lumineux autour des 3 tranches de la fenêtre des 6 accords */
  readonly windowFramePath = computed<string>(() => {
    const cx = 170;
    const cy = 170;
    const rInner = 54;
    const rOuter = 144;
    const step = (2 * Math.PI) / 12;
    const act = this.activeSliceIndex();
    const a0 = -Math.PI / 2 + (act - 1.5) * step;
    const a1 = -Math.PI / 2 + (act + 1.5) * step;

    const x1 = cx + rOuter * Math.cos(a0);
    const y1 = cy + rOuter * Math.sin(a0);
    const x2 = cx + rOuter * Math.cos(a1);
    const y2 = cy + rOuter * Math.sin(a1);
    const x3 = cx + rInner * Math.cos(a1);
    const y3 = cy + rInner * Math.sin(a1);
    const x4 = cx + rInner * Math.cos(a0);
    const y4 = cy + rInner * Math.sin(a0);
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rOuter} ${rOuter} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${rInner} ${rInner} 0 0 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`;
  });

  /** Ligne pointillée 180° uniquement par rapport à l'accord sélectionné (sous le texte et le centre) */
  readonly tritoneLine = computed<{
    x1: number; y1: number; x2: number; y2: number;
    fromIdx: number; toIdx: number;
  } | null>(() => {
    const show = this.tritoneOverlayPinned() || this.tritoneHoverActive() || this.activeDemoId() === 'tritone';
    if (!show) return null;

    const fromIdx = this.activeChordSliceIndex();
    const toIdx = (fromIdx + 6) % 12;
    const s1 = this.slices[fromIdx];
    const s2 = this.slices[toIdx];
    return {
      x1: s1.tritoneX,
      y1: s1.tritoneY,
      x2: s2.tritoneX,
      y2: s2.tritoneY,
      fromIdx,
      toIdx
    };
  });

  /** Étapes du Tour des 12 tonalités — démarre sur l'accord/tonalité sélectionné */
  readonly drillSteps = computed<TourStep[]>(() => {
    const startPc = this.drillStartPc() ?? this.activeChordRoot()?.pitchClass ?? this.keyRoot().pitchClass;
    const modeDir = this.drillDirection();
    const type = this.drillChordType();
    const steps: TourStep[] = [];

    if (type === 'ii-v-i') {
      const startMajorIdx = Math.max(0, this.theory.circleMajor.findIndex(r => r.pitchClass === startPc));
      let keyOrder: number[];

      if (modeDir === 'jazz-chain') {
        // Chaîne Jazz Imaj7 → im7 (Aebersold / Tune Up) : 2 orbites de 6 tonalités par tons entiers (−2 pas ↺),
        // reliées par un glissement d'1 demi-ton (ex: Dmaj7 → C♯m7 → F♯7 → Bmaj7) pour couvrir les 12 tonalités.
        const orbit1 = Array.from({ length: 6 }, (_, k) => (startMajorIdx - 2 * k + 24) % 12);
        const orbit2Start = (startMajorIdx + 5) % 12;
        const orbit2 = Array.from({ length: 6 }, (_, k) => (orbit2Start - 2 * k + 24) % 12);
        keyOrder = [...orbit1, ...orbit2];
      } else {
        const dir = modeDir === 'fifths' ? 1 : -1;
        keyOrder = Array.from({ length: 12 }, (_, k) => (startMajorIdx + k * dir + 120) % 12);
      }

      for (const idx of keyOrder) {
        const majorRoot = this.theory.circleMajor[idx];
        const iiIdx = (idx + 11) % 12;
        const vIdx = (idx + 1) % 12;
        const iiRoot = this.theory.circleMinor[iiIdx];
        const vRoot = this.theory.circleMajor[vIdx];
        steps.push(
          {
            sliceIndex: iiIdx,
            root: iiRoot,
            chordId: 'm7',
            label: `${this.theory.formatChordName(iiRoot, 'm7', this.lang())} (ii7)`,
            keyRoot: majorRoot,
            scaleId: 'major',
            ring: 'minor'
          },
          {
            sliceIndex: vIdx,
            root: vRoot,
            chordId: '7',
            label: `${this.theory.formatChordName(vRoot, '7', this.lang())} (V7)`,
            keyRoot: majorRoot,
            scaleId: 'major',
            ring: 'major'
          },
          {
            sliceIndex: idx,
            root: majorRoot,
            chordId: 'maj7',
            label: `${this.theory.formatChordName(majorRoot, 'maj7', this.lang())} (Imaj7)`,
            keyRoot: majorRoot,
            scaleId: 'major',
            ring: 'major'
          }
        );
      }
      return steps;
    }

    const dir = modeDir === 'fifths' ? 1 : -1;

    if (type === 'm7') {
      const startMinorIdx = Math.max(0, this.theory.circleMinor.findIndex(r => r.pitchClass === startPc));
      for (let k = 0; k < 12; k++) {
        const idx = (startMinorIdx + k * dir + 120) % 12;
        const minorRoot = this.theory.circleMinor[idx];
        steps.push({
          sliceIndex: idx,
          root: minorRoot,
          chordId: 'm7',
          label: this.theory.formatChordName(minorRoot, 'm7', this.lang()),
          keyRoot: minorRoot,
          scaleId: 'dorian',
          ring: 'minor'
        });
      }
      return steps;
    }

    const startMajorIdx = Math.max(0, this.theory.circleMajor.findIndex(r => r.pitchClass === startPc));
    for (let k = 0; k < 12; k++) {
      const idx = (startMajorIdx + k * dir + 120) % 12;
      const majorRoot = this.theory.circleMajor[idx];
      steps.push({
        sliceIndex: idx,
        root: majorRoot,
        chordId: type,
        label: this.theory.formatChordName(majorRoot, type, this.lang()),
        keyRoot: majorRoot,
        scaleId: 'major',
        ring: 'major'
      });
    }
    return steps;
  });

  readonly currentDrillStep = computed<TourStep | null>(() => {
    const list = this.drillSteps();
    if (list.length === 0) return null;
    return list[this.drillStepIdx() % list.length];
  });

  readonly nextDrillStep = computed<TourStep | null>(() => {
    const list = this.drillSteps();
    if (list.length === 0) return null;
    return list[(this.drillStepIdx() + 1) % list.length];
  });

  readonly slices: WheelSlice[] = this.buildWheelSlices();

  ngOnDestroy(): void {
    this.stopAllPlayback();
  }

  private buildWheelSlices(): WheelSlice[] {
    const cx = 170;
    const cy = 170;
    const rOuter = 144;
    const rMid = 98;
    const rInner = 54;
    const rSig = 159;
    const step = (2 * Math.PI) / 12;
    const sigLabels = ['0', '1♯', '2♯', '3♯', '4♯', '5♯', '6♯', '5♭', '4♭', '3♭', '2♭', '1♭'];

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
      const centerAngle = -Math.PI / 2 + i * step;
      const a0 = centerAngle - step / 2;
      const a1 = centerAngle + step / 2;
      const cos = Math.cos(centerAngle);
      const sin = Math.sin(centerAngle);

      return {
        index: i,
        majorRoot: this.theory.circleMajor[i],
        minorRoot: this.theory.circleMinor[i],
        sigLabel: sigLabels[i],
        outerPath: arcSlice(rMid, rOuter, a0, a1),
        innerPath: arcSlice(rInner, rMid, a0, a1),
        outerLabelX: cx + 127 * cos,
        outerLabelY: cy + 127 * sin + 4.5,
        outerDegX: cx + 109 * cos,
        outerDegY: cy + 109 * sin + 3.2,
        innerLabelX: cx + 82 * cos,
        innerLabelY: cy + 82 * sin + 3.5,
        innerDegX: cx + 65 * cos,
        innerDegY: cy + 65 * sin + 2.8,
        sigX: cx + rSig * cos,
        sigY: cy + rSig * sin + 3.2,
        tritoneX: cx + 145 * cos,
        tritoneY: cy + 145 * sin
      };
    });
  }

  getOuterDegreeBadge(sliceIndex: number): string {
    if (this.isDrillFocus()) return '';
    const act = this.activeSliceIndex();
    const diff = (sliceIndex - act + 12) % 12;
    if (this.isMinorMode()) {
      if (diff === 11) return '♭VI';
      if (diff === 0) return '♭III';
      if (diff === 1) return '♭VII';
      return '';
    }
    if (diff === 11) return 'IV';
    if (diff === 0) return 'I';
    if (diff === 1) return 'V';
    return '';
  }

  getInnerDegreeBadge(sliceIndex: number): string {
    if (this.isDrillFocus()) return '';
    const act = this.activeSliceIndex();
    const diff = (sliceIndex - act + 12) % 12;
    if (this.isMinorMode()) {
      if (diff === 11) return 'iv';
      if (diff === 0) return 'i';
      if (diff === 1) return 'v';
      return '';
    }
    if (diff === 11) return 'ii';
    if (diff === 0) return 'vi';
    if (diff === 1) return 'iii';
    return '';
  }

  setTab(tab: CircleTab): void {
    this.stopAllPlayback();
    if (tab !== 'practice') {
      this.drillStartPc.set(null);
      this.drillStepIdx.set(0);
    }
    this.activeTab.set(tab);
  }

  toggleTritoneOverlay(): void {
    this.tritoneOverlayPinned.update(v => !v);
  }

  isNeighborSlice(index: number): boolean {
    const active = this.activeSliceIndex();
    return index === (active + 11) % 12 || index === (active + 1) % 12;
  }

  onSliceClick(slice: WheelSlice, ring: 'major' | 'minor'): void {
    this.stopAllPlayback();
    this.drillStartPc.set(null);
    this.drillStepIdx.set(0);
    if (ring === 'major') {
      this.keySelect.emit({ root: slice.majorRoot, scaleId: 'major' });
    } else {
      this.keySelect.emit({ root: slice.minorRoot, scaleId: 'natural_minor' });
    }
  }

  previewChord(root: NoteIdentity, chordId: string, sliceIndex?: number, ring?: 'major' | 'minor'): void {
    this.chordSelect.emit({ root, chordId });
    if (sliceIndex !== undefined) {
      this.highlightedSlice.set(sliceIndex);
      this.highlightedRing.set(ring ?? 'major');
    }
    const def = this.theory.getChordById(chordId);
    const baseMidi = 48 + root.pitchClass;
    const notes = def.intervals.map((iv, idx) => baseMidi + iv + (idx > 0 && iv < 3 ? 12 : 0));
    this.audio.playChordStrum(notes, 0.04, 1.45);
  }

  // =========================================================================
  // INTERACTIVE AUDIO DEMOS + SEND TO PLAYER (Guide tab)
  // =========================================================================

  private buildDemoSequence(demoId: GuideDemoId): DemoStep[] {
    const act = this.activeSliceIndex();
    const maj = (offset: number) => this.theory.circleMajor[(act + offset + 12) % 12];
    const min = (offset: number) => this.theory.circleMinor[(act + offset + 12) % 12];

    if (demoId === 'pop6') {
      return [
        { root: maj(0), chordId: 'maj', slice: act, ring: 'major' },
        { root: maj(1), chordId: 'maj', slice: (act + 1) % 12, ring: 'major' },
        { root: min(0), chordId: 'min', slice: act, ring: 'minor' },
        { root: maj(-1), chordId: 'maj', slice: (act + 11) % 12, ring: 'major' }
      ];
    }
    if (demoId === 'fifths') {
      return [-2, -1, 0, 1].map(off => ({
        root: maj(off),
        chordId: 'maj',
        slice: (act + off + 12) % 12,
        ring: 'major'
      }));
    }
    if (demoId === 'fourths') {
      return [
        { root: min(1), chordId: 'm7', slice: (act + 1) % 12, ring: 'minor' },
        { root: maj(3), chordId: '7', slice: (act + 3) % 12, ring: 'major' },
        { root: min(-1), chordId: 'm7', slice: (act + 11) % 12, ring: 'minor' },
        { root: maj(1), chordId: '7', slice: (act + 1) % 12, ring: 'major' },
        { root: maj(0), chordId: 'maj7', slice: act, ring: 'major' }
      ];
    }
    if (demoId === 'modulate') {
      return [
        { root: maj(0), chordId: 'maj7', slice: act, ring: 'major' },
        { root: maj(-1), chordId: 'maj7', slice: (act + 11) % 12, ring: 'major' },
        { root: maj(2), chordId: '7', slice: (act + 2) % 12, ring: 'major' },
        { root: maj(1), chordId: 'maj7', slice: (act + 1) % 12, ring: 'major' }
      ];
    }
    const vIdx = (act + 1) % 12;
    const tritoneOfV = (vIdx + 6) % 12;
    return [
      { root: min(-1), chordId: 'm7', slice: (act + 11) % 12, ring: 'minor' },
      { root: this.theory.circleMajor[tritoneOfV], chordId: '7', slice: tritoneOfV, ring: 'major' },
      { root: maj(0), chordId: 'maj7', slice: act, ring: 'major' }
    ];
  }

  playGuideDemo(demoId: GuideDemoId): void {
    if (this.activeDemoId() === demoId) {
      this.stopDemo();
      return;
    }
    this.stopAllPlayback();
    this.activeDemoId.set(demoId);

    const sequence = this.buildDemoSequence(demoId);
    const stepMs = 1050;
    sequence.forEach((item, idx) => {
      const t = setTimeout(() => {
        this.previewChord(item.root, item.chordId, item.slice, item.ring);
      }, idx * stepMs);
      this.demoTimers.push(t);
    });

    const endTimer = setTimeout(() => {
      this.activeDemoId.set(null);
      this.highlightedSlice.set(null);
      this.highlightedRing.set(null);
    }, sequence.length * stepMs + 250);
    this.demoTimers.push(endTimer);
  }

  sendDemoToPlayer(demoId: GuideDemoId): void {
    this.stopAllPlayback();
    const sequence = this.buildDemoSequence(demoId);
    const now = Date.now();
    const songId = `circle-${demoId}-${now}`;
    const keyAscii = this.theory.formatNoteAscii(this.theory.circleMajor[this.activeSliceIndex()]);
    const keyLbl = this.theory.formatNote(this.theory.circleMajor[this.activeSliceIndex()], this.lang());
    const isFr = this.i18n.lang() === 'fr';

    const metaMap: Record<GuideDemoId, { titleFr: string; titleEn: string; bpm: number; vl: boolean }> = {
      pop6: { titleFr: 'Fenêtre 6 accords · I–V–vi–IV', titleEn: '6-Chord Window · I–V–vi–IV', bpm: 100, vl: false },
      fifths: { titleFr: 'Quintes ↻ (Hey Joe)', titleEn: 'Fifths ↻ (Hey Joe)', bpm: 92, vl: false },
      fourths: { titleFr: 'Quartes ↺ (Chaîne II–V–I)', titleEn: 'Fourths ↺ (II–V–I Chain)', bpm: 108, vl: true },
      modulate: { titleFr: 'Modulation douce → V', titleEn: 'Smooth Modulation → V', bpm: 96, vl: true },
      tritone: { titleFr: 'Substitution tritonique · ii–♭II7–I', titleEn: 'Tritone Sub · ii–♭II7–I', bpm: 94, vl: true }
    };
    const meta = metaMap[demoId];

    const song: Song = {
      id: songId,
      title: `${isFr ? meta.titleFr : meta.titleEn} (${keyLbl})`,
      artist: isFr ? 'Cercle des Quintes' : 'Circle of Fifths',
      category: isFr ? 'Cercle des Quintes' : 'Circle of Fifths',
      bpm: meta.bpm,
      timeSignature: 4,
      defaultKeyRoot: keyAscii,
      defaultScaleId: 'major',
      measures: sequence.map((st, idx) => ({
        id: `c-${now}-${idx}`,
        chord: this.formatChordAscii(st.root, st.chordId),
        beats: 4,
        ...(idx === 0 ? { keyRoot: keyAscii, keyScaleId: 'major', section: isFr ? 'Boucle' : 'Loop' } : {})
      }))
    };

    this.storage.saveSongs([song, ...this.storage.loadSongs()]);
    this.openInPlayer.emit({ songId, enableVoiceLeading: meta.vl });
  }

  stopDemo(): void {
    for (const t of this.demoTimers) clearTimeout(t);
    this.demoTimers = [];
    this.activeDemoId.set(null);
    this.highlightedSlice.set(null);
    this.highlightedRing.set(null);
  }

  // =========================================================================
  // PRACTICE: 12-KEY CIRCLE TOUR (4-BEAT METRONOME + NEXT PREVIEW)
  // =========================================================================

  toggleDrillRun(): void {
    if (this.drillRunning()) {
      this.stopDrill(true);
      return;
    }
    this.stopAllPlayback();
    this.drillStartPc.set(this.activeChordRoot()?.pitchClass ?? this.keyRoot().pitchClass);
    this.drillStepIdx.set(0);
    this.startDrillLoop();
  }

  private startDrillLoop(): void {
    this.drillRunning.set(true);
    this.drillBeat.set(0);
    this.triggerDrillStep(this.drillStepIdx(), true);

    const beatMs = Math.round((60 / this.drillBpm()) * 1000);
    this.drillTimerId = setInterval(() => {
      const nextBeat = (this.drillBeat() + 1) % 4;
      this.drillBeat.set(nextBeat);
      if (nextBeat === 0) {
        const len = this.drillSteps().length;
        const nextIdx = (this.drillStepIdx() + 1) % len;
        this.drillStepIdx.set(nextIdx);
        this.triggerDrillStep(nextIdx, true);
      } else {
        this.audio.playMetronomeClick(false);
      }
    }, beatMs);
  }

  stepDrill(delta: -1 | 1): void {
    this.stopDrill(false);
    if (this.drillStartPc() === null) {
      this.drillStartPc.set(this.activeChordRoot()?.pitchClass ?? this.keyRoot().pitchClass);
      this.drillStepIdx.set(delta > 0 ? 0 : this.drillSteps().length - 1);
      this.drillBeat.set(0);
      this.triggerDrillStep(this.drillStepIdx(), false);
      return;
    }
    const len = this.drillSteps().length;
    const next = (this.drillStepIdx() + delta + len) % len;
    this.drillStepIdx.set(next);
    this.drillBeat.set(0);
    this.triggerDrillStep(next, false);
  }

  setDrillBpm(bpm: number): void {
    this.drillBpm.set(bpm);
    if (this.drillRunning()) {
      this.stopDrill(false);
      this.startDrillLoop();
    }
  }

  setDrillDirection(dir: DrillDirection): void {
    this.stopDrill(true);
    this.drillDirection.set(dir);
    this.drillStepIdx.set(0);
  }

  setDrillChordType(type: DrillChordType): void {
    this.stopDrill(true);
    this.drillChordType.set(type);
    if (type !== 'ii-v-i' && this.drillDirection() === 'jazz-chain') {
      this.drillDirection.set('fourths');
    } else if (type === 'ii-v-i') {
      this.drillDirection.set('jazz-chain');
    }
    this.drillStepIdx.set(0);
  }

  private triggerDrillStep(idx: number, withClick: boolean): void {
    const list = this.drillSteps();
    const step = list[idx % list.length];
    const nextStep = list[(idx + 1) % list.length];
    if (!step) return;

    this.keySelect.emit({ root: step.keyRoot, scaleId: step.scaleId });
    this.previewChord(step.root, step.chordId, step.sliceIndex, step.ring);
    if (nextStep) {
      this.previewChordChange.emit({ root: nextStep.root, chordId: nextStep.chordId });
    }
    if (withClick) {
      this.audio.playMetronomeClick(true);
    }
  }

  stopDrill(clearFocus = true): void {
    if (this.drillTimerId !== null) {
      clearInterval(this.drillTimerId);
      this.drillTimerId = null;
    }
    this.drillRunning.set(false);
    this.drillBeat.set(-1);
    if (clearFocus) {
      this.drillStartPc.set(null);
      this.highlightedSlice.set(null);
      this.highlightedRing.set(null);
      this.previewChordChange.emit(null);
    }
  }

  private stopAllPlayback(): void {
    this.stopDemo();
    this.stopDrill();
  }

  private formatChordAscii(root: NoteIdentity, chordId: string): string {
    const def = this.theory.getChordById(chordId);
    const suffixAscii = def.symbol.replace(/♭/g, 'b').replace(/♯/g, '#');
    return `${this.theory.formatNoteAscii(root)}${suffixAscii}`;
  }
}
