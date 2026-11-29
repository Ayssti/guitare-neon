import { Component, computed, effect, inject, input, linkedSignal, output, signal } from '@angular/core';
import {
  ChordVoicing,
  DisplayMode,
  NotationLang,
  NoteIdentity,
  TuningDefinition,
  VoicingCategory
} from '../../models/music.models';
import { MusicTheoryService } from '../../services/music-theory.service';
import { AudioEngineService } from '../../services/audio-engine.service';
import { I18nService } from '../../services/i18n.service';

type CategoryFilter = 'all' | VoicingCategory;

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
  readonly tuning = input.required<TuningDefinition>();
  readonly lang = input<NotationLang>('FR');
  readonly displayMode = input<DisplayMode>('NOTES');
  readonly capoFret = input<number>(0);
  readonly leftHanded = input<boolean>(false);
  readonly voiceLeading = input<boolean>(false);

  readonly voicingSelected = output<ChordVoicing | null>();

  readonly stringX = [32, 58, 84, 110, 136, 162];
  readonly fretY = [34, 66, 98, 130, 162, 194];

  readonly categoryFilter = signal<CategoryFilter>('all');
  private lastEmittedVoicing: ChordVoicing | null = null;

  readonly allVoicings = computed<ChordVoicing[]>(() =>
    this.theory.generateVoicings(this.chordRoot(), this.chordId(), this.tuning(), this.i18n.lang())
  );

  readonly hasOpenVoicings = computed<boolean>(() =>
    this.allVoicings().some(v => v.category === 'open')
  );

  readonly hasTriadVoicings = computed<boolean>(() =>
    this.allVoicings().some(v => v.category === 'triad')
  );

  readonly voicings = computed<ChordVoicing[]>(() => {
    const all = this.allVoicings();
    const filter = this.categoryFilter();
    if (filter === 'all') return all;
    const filtered = all.filter(v => v.category === filter);
    return filtered.length > 0 ? filtered : all;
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
    return this.leftHanded() ? this.stringX[5 - stringIdx] : this.stringX[stringIdx];
  }

  setFilter(filter: CategoryFilter): void {
    this.categoryFilter.set(filter);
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
    const midiNotes: number[] = [];
    v.frets.forEach((fret, stringIdx) => {
      if (fret !== null) {
        midiNotes.push(this.tuning().midiNotes[stringIdx] + fret);
      }
    });
    this.audio.playChordStrum(midiNotes, 0.045, 1.8, 'guitar');
  }

  getDotLabel(stringIdx: number, fret: number): string {
    const midi = this.tuning().midiNotes[stringIdx] + fret;
    const pc = midi % 12;
    const chordDef = this.theory.getChordById(this.chordId());
    const chordNotes = this.theory.getChordNotes(this.chordRoot(), this.chordId());
    const matchIdx = chordNotes.findIndex(n => n.pitchClass === pc);

    if (this.displayMode() === 'INTERVALS') {
      return matchIdx >= 0 ? this.theory.formatInterval(chordDef.intervalLabels[matchIdx]) : '';
    }
    if (matchIdx >= 0) {
      return this.theory.formatNote(chordNotes[matchIdx], this.lang());
    }
    return this.theory.formatPitchClassFallback(pc, this.lang());
  }

  getDotColor(stringIdx: number, fret: number): string {
    const midi = this.tuning().midiNotes[stringIdx] + fret;
    const pc = midi % 12;
    const chordDef = this.theory.getChordById(this.chordId());
    const chordNotes = this.theory.getChordNotes(this.chordRoot(), this.chordId());
    const matchIdx = chordNotes.findIndex(n => n.pitchClass === pc);
    const role = matchIdx >= 0 ? this.theory.getHarmonicRole(chordDef.intervalLabels[matchIdx]) : 'scale';

    const map: Record<string, string> = {
      root: '#dc322f',
      third: '#2aa198',
      fifth: '#b58900',
      seventh: '#6c71c4',
      extension: '#d33682',
      scale: '#268bd2'
    };
    return map[role] || '#268bd2';
  }
}
