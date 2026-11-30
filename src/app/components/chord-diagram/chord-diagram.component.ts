import { Component, computed, effect, inject, input, linkedSignal, output, signal } from '@angular/core';
import {
  ChordVoicing,
  DisplayMode,
  InstrumentMode,
  NotationLang,
  NoteIdentity,
  TuningDefinition,
  VoicingCategory
} from '../../models/music.models';
import { MusicTheoryService } from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { I18nService } from '../../services/i18n.service';

type CategoryFilter = 'all' | VoicingCategory;
type NeckZoneFilter = 'all' | 'low' | 'mid' | 'high';

@Component({
  selector: 'app-chord-diagram',
  templateUrl: './chord-diagram.component.html',
  styleUrl: './chord-diagram.component.scss'
})
export class ChordDiagramComponent {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  private readonly audio = inject(AudioEngineService);

  readonly chordRoot = input.required<NoteIdentity>();
  readonly chordId = input<string>('maj7');
  readonly chordBass = input<NoteIdentity | null>(null);
  readonly tuning = input.required<TuningDefinition>();
  readonly instrumentMode = input<InstrumentMode>('guitar');
  readonly lang = input<NotationLang>('FR');
  readonly displayMode = input<DisplayMode>('NOTES');
  readonly capoFret = input<number>(0);
  readonly leftHanded = input<boolean>(false);
  readonly voiceLeading = input<boolean>(false);
  readonly expanded = input<boolean>(false);

  readonly expandedChange = output<boolean>();
  readonly voicingSelected = output<ChordVoicing | null>();

  readonly stringCount = computed<number>(() => this.tuning().midiNotes.length);
  readonly stringX = computed<number[]>(() => {
    const count = this.stringCount();
    const xStart = count === 4 ? 44 : count === 7 ? 28 : 32;
    const xEnd = count === 4 ? 150 : count === 7 ? 166 : 162;
    if (count <= 1) return [(xStart + xEnd) / 2];
    const step = (xEnd - xStart) / (count - 1);
    return Array.from({ length: count }, (_, i) => Math.round((xStart + i * step) * 10) / 10);
  });
  readonly nutBounds = computed<{ x1: number; x2: number }>(() => {
    const xs = this.stringX();
    return { x1: xs[0] - 2, x2: xs[xs.length - 1] + 2 };
  });
  readonly dotRadius = computed<number>(() => (this.stringCount() >= 7 ? 9.5 : 11));
  readonly fretY = [34, 66, 98, 130, 162, 194];

  readonly categoryFilter = signal<CategoryFilter>('all');
  readonly neckZone = signal<NeckZoneFilter>('all');
  private lastEmittedVoicing: ChordVoicing | null = null;

  readonly inversionOptions = computed<{ idx: number; labelKey: string; bassNote: NoteIdentity }[]>(() => {
    const chordNotes = this.theory.getChordNotes(this.chordRoot(), this.chordId());
    const seen = new Set<number>();
    const unique: NoteIdentity[] = [];
    for (const n of chordNotes) {
      if (!seen.has(n.pitchClass)) {
        seen.add(n.pitchClass);
        unique.push(n);
      }
      if (unique.length === 4) break;
    }
    const keys = ['diagram.invRoot', 'diagram.inv1', 'diagram.inv2', 'diagram.inv3'];
    return unique.map((bassNote, idx) => ({ idx, labelKey: keys[idx], bassNote }));
  });

  readonly selectedInversion = linkedSignal<{ rootPc: number; chordId: string; bassPc: number | null }, number>({
    source: () => ({
      rootPc: this.chordRoot().pitchClass,
      chordId: this.chordId(),
      bassPc: this.chordBass()?.pitchClass ?? null
    }),
    computation: (src) => {
      if (src.bassPc === null || src.bassPc === src.rootPc) return 0;
      const match = this.inversionOptions().find(opt => opt.bassNote.pitchClass === src.bassPc);
      return match ? match.idx : -1;
    }
  });

  readonly effectiveBass = computed<NoteIdentity | null>(() => {
    const inv = this.selectedInversion();
    if (inv === -1) return this.chordBass();
    if (inv === 0) return null;
    return this.inversionOptions()[inv]?.bassNote ?? null;
  });

  readonly allVoicings = computed<ChordVoicing[]>(() => {
    const bass = this.effectiveBass();
    const raw = this.theory.generateVoicings(this.chordRoot(), this.chordId(), this.tuning(), this.i18n.lang(), bass);
    const targetBassPc = bass ? bass.pitchClass : this.chordRoot().pitchClass;
    const matched = raw.filter(v => this.getLowestPitchClass(v) === targetBassPc);
    return matched.length > 0 ? matched : raw;
  });

  readonly hasShellVoicings = computed<boolean>(() =>
    this.allVoicings().some(v => v.category === 'shell')
  );

  readonly hasTriadVoicings = computed<boolean>(() =>
    this.allVoicings().some(v => v.category === 'triad')
  );

  private readonly categoryVoicings = computed<ChordVoicing[]>(() => {
    const all = this.allVoicings();
    const filter = this.categoryFilter();
    if (filter === 'all') {
      // Dédoublonne par doigté exact en vue "Tous" (ex: un shell ouvert déjà présent dans Accords)
      const seen = new Set<string>();
      return all.filter(v => {
        const key = v.frets.join(',');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    const filtered = all.filter(v => v.category === filter);
    return filtered.length > 0 ? filtered : all;
  });

  readonly availableZones = computed<{ low: boolean; mid: boolean; high: boolean }>(() => {
    const list = this.categoryVoicings();
    return {
      low: list.some(v => this.matchesZone(v, 'low')),
      mid: list.some(v => this.matchesZone(v, 'mid')),
      high: list.some(v => this.matchesZone(v, 'high'))
    };
  });

  readonly voicings = computed<ChordVoicing[]>(() => {
    const list = this.categoryVoicings();
    const zone = this.neckZone();
    if (zone === 'all') return list;
    const zoned = list.filter(v => this.matchesZone(v, zone));
    return zoned.length > 0 ? zoned : list;
  });

  // Réinitialise l'index à 0, ou sélectionne automatiquement le voicing le plus proche si Voice Leading est actif
  readonly selectedIndex = linkedSignal<ChordVoicing[], number>({
    source: this.voicings,
    computation: (list) => {
      if (!this.voiceLeading() || !this.lastEmittedVoicing || list.length <= 1) {
        return 0;
      }
      return this.findClosestVoicingIndex(list, this.lastEmittedVoicing);
    }
  });

  readonly currentVoicing = computed<ChordVoicing | null>(() =>
    this.voicings()[this.selectedIndex()] ?? null
  );

  constructor() {
    effect(() => {
      const v = this.currentVoicing();
      if (v) {
        this.lastEmittedVoicing = v;
      }
      this.voicingSelected.emit(v);
    });
  }

  private getVoicingCenter(v: ChordVoicing): { avgFret: number; stringMask: number; avgString: number } {
    let fretSum = 0;
    let strSum = 0;
    let count = 0;
    let mask = 0;
    v.frets.forEach((f, idx) => {
      if (f !== null) {
        fretSum += f === 0 ? 0.6 : f;
        strSum += idx;
        count++;
        mask |= 1 << idx;
      }
    });
    return {
      avgFret: count > 0 ? fretSum / count : v.baseFret,
      stringMask: mask,
      avgString: count > 0 ? strSum / count : 2.5
    };
  }

  private findClosestVoicingIndex(candidates: ChordVoicing[], prev: ChordVoicing): number {
    const ref = this.getVoicingCenter(prev);
    let bestIdx = 0;
    let bestCost = Number.POSITIVE_INFINITY;

    candidates.forEach((cand, idx) => {
      const cur = this.getVoicingCenter(cand);
      const fretDist = Math.abs(cur.avgFret - ref.avgFret);
      const strDist = Math.abs(cur.avgString - ref.avgString);
      // Bonus si le jeu de cordes correspond (idéal pour les triades sur le même groupe de 3 cordes)
      const sameStringsBonus = cur.stringMask === ref.stringMask ? -1.4 : 0;
      const sameCategoryBonus = cand.category === prev.category ? -0.6 : 0;
      const cost = fretDist * 2.2 + strDist * 1.15 + sameStringsBonus + sameCategoryBonus;
      if (cost < bestCost) {
        bestCost = cost;
        bestIdx = idx;
      }
    });

    return bestIdx;
  }

  getStringX(stringIdx: number): number {
    const xs = this.stringX();
    const count = xs.length;
    const idx = this.leftHanded() ? count - 1 - stringIdx : stringIdx;
    return xs[Math.max(0, Math.min(count - 1, idx))];
  }

  getStringStrokeWidth(stringIdx: number): number {
    const count = this.stringCount();
    const t = count > 1 ? stringIdx / (count - 1) : 0;
    return this.instrumentMode() === 'bass' ? 2.8 - t * 1.1 : 2.2 - t * 1.0;
  }

  setFilter(filter: CategoryFilter): void {
    this.categoryFilter.set(filter);
  }

  setNeckZone(zone: NeckZoneFilter): void {
    this.neckZone.set(zone);
  }

  setInversion(invIdx: number): void {
    this.selectedInversion.set(invIdx);
  }

  onInversionSelect(event: Event): void {
    this.setInversion(Number((event.target as HTMLSelectElement).value));
  }

  onZoneSelect(event: Event): void {
    this.setNeckZone((event.target as HTMLSelectElement).value as NeckZoneFilter);
  }

  toggleExpanded(): void {
    this.expandedChange.emit(!this.expanded());
  }

  selectAndPlayVoicing(index: number): void {
    this.selectVoicing(index);
    const v = this.voicings()[this.selectedIndex()];
    if (v) this.strumVoicing(v);
  }

  private getLowestPitchClass(v: ChordVoicing): number | null {
    const openNotes = this.tuning().midiNotes;
    let minMidi = Number.POSITIVE_INFINITY;
    v.frets.forEach((f, idx) => {
      if (f !== null && idx < openNotes.length) {
        const midi = openNotes[idx] + f;
        if (midi < minMidi) minMidi = midi;
      }
    });
    return Number.isFinite(minMidi) ? ((minMidi % 12) + 12) % 12 : null;
  }

  private matchesZone(v: ChordVoicing, zone: Exclude<NeckZoneFilter, 'all'>): boolean {
    const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
    const anchor = fretted.length > 0 ? Math.min(...fretted) : 1;
    if (zone === 'low') return anchor <= 4;
    if (zone === 'mid') return anchor >= 5 && anchor <= 8;
    return anchor >= 9;
  }

  getDifficultyLabel(v: ChordVoicing): string {
    if (v.difficulty === 'easy') return this.i18n.t('diagram.diffEasy');
    if (v.difficulty === 'barre') return this.i18n.t('diagram.diffBarre');
    if (v.difficulty === 'jazz') return this.i18n.t('diagram.diffJazz');
    return '';
  }

  selectVoicing(index: number): void {
    const len = this.voicings().length;
    if (len === 0) return;
    this.selectedIndex.set(((index % len) + len) % len);
  }

  prevVoicing(): void {
    this.selectVoicing(this.selectedIndex() - 1);
  }

  nextVoicing(): void {
    this.selectVoicing(this.selectedIndex() + 1);
  }

  getBarreRect(voicing: ChordVoicing): { x: number; y: number; width: number } | null {
    const barreFret = voicing.barres?.[0];
    if (!barreFret) return null;
    const indices = voicing.frets
      .map((f, idx) => (f === barreFret ? idx : -1))
      .filter(idx => idx >= 0);
    if (indices.length < 2) return null;
    const xs = indices.map(idx => this.getStringX(idx));
    const x1 = Math.min(...xs);
    const x2 = Math.max(...xs);
    const y = 34 + (barreFret - voicing.baseFret + 0.5) * 32;
    return { x: x1 - 11, y: y - 9, width: x2 - x1 + 22 };
  }

  strumCurrentVoicing(): void {
    const v = this.currentVoicing();
    if (!v) return;
    this.strumVoicing(v);
  }

  private strumVoicing(v: ChordVoicing): void {
    const midiNotes: number[] = [];
    v.frets.forEach((fret, stringIdx) => {
      if (fret !== null) {
        midiNotes.push(this.tuning().midiNotes[stringIdx] + fret);
      }
    });
    const mode: InstrumentMode = this.instrumentMode() === 'bass' ? 'bass' : 'guitar';
    this.audio.playChordStrum(midiNotes, mode === 'bass' ? 0.085 : 0.045, 1.8, mode);
  }

  private readonly chordDotLookup = computed<Map<number, { label: string; color: string }>>(() => {
    const chordDef = this.theory.getChordById(this.chordId());
    const chordNotes = this.theory.getChordNotes(this.chordRoot(), this.chordId());
    const isIntervals = this.displayMode() === 'INTERVALS';
    const lang = this.lang();
    const roleColors: Record<string, string> = {
      root: '#dc322f',
      third: '#2aa198',
      fifth: '#b58900',
      seventh: '#6c71c4',
      extension: '#d33682',
      scale: '#268bd2'
    };
    const map = new Map<number, { label: string; color: string }>();
    chordNotes.forEach((n, idx) => {
      if (map.has(n.pitchClass)) return;
      const intervalLbl = chordDef.intervalLabels[idx];
      const role = this.theory.getHarmonicRole(intervalLbl);
      map.set(n.pitchClass, {
        label: isIntervals ? this.theory.formatInterval(intervalLbl) : this.theory.formatNote(n, lang),
        color: roleColors[role] || '#268bd2'
      });
    });
    return map;
  });

  getDotLabel(stringIdx: number, fret: number): string {
    const pc = (this.tuning().midiNotes[stringIdx] + fret) % 12;
    const hit = this.chordDotLookup().get(pc);
    if (hit) return hit.label;
    return this.displayMode() === 'INTERVALS' ? '' : this.theory.formatPitchClassFallback(pc, this.lang());
  }

  getDotColor(stringIdx: number, fret: number): string {
    const pc = (this.tuning().midiNotes[stringIdx] + fret) % 12;
    return this.chordDotLookup().get(pc)?.color ?? '#268bd2';
  }
}
