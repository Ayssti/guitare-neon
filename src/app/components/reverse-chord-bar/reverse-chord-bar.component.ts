import { Component, computed, inject } from '@angular/core';
import { CompatibleScaleMatch, MusicTheoryService, ReverseChordMatch } from '../../services/music-theory.service';
import { I18nService } from '../../services/i18n.service';
import { AppStore } from '../../store/app.store';

@Component({
  selector: 'app-reverse-chord-bar',
  templateUrl: './reverse-chord-bar.component.html',
  styleUrl: './reverse-chord-bar.component.scss'
})
export class ReverseChordBarComponent {
  readonly theory = inject(MusicTheoryService);
  readonly i18n = inject(I18nService);
  readonly store = inject(AppStore);

  readonly midiNotes = this.store.reverseMidiNotes;
  readonly lang = this.store.lang;

  readonly sortedNoteNames = computed<string[]>(() => {
    const sorted = [...this.midiNotes()].sort((a, b) => a - b);
    const seen = new Set<number>();
    const names: string[] = [];
    for (const m of sorted) {
      const pc = ((m % 12) + 12) % 12;
      if (!seen.has(pc)) {
        seen.add(pc);
        names.push(this.theory.formatPitchClassFallback(pc, this.lang()));
      }
    }
    return names;
  });

  readonly chordMatches = computed<ReverseChordMatch[]>(() =>
    this.theory.identifyChords(this.midiNotes())
  );

  readonly scaleMatches = computed<CompatibleScaleMatch[]>(() => {
    const topRootPc = this.chordMatches()[0]?.root.pitchClass;
    return this.theory.findCompatibleScales(this.midiNotes(), topRootPc);
  });

  formatMatch(m: ReverseChordMatch): string {
    const base = this.theory.formatChordName(m.root, m.chordId, this.lang());
    return m.bass ? `${base} / ${this.theory.formatNote(m.bass, this.lang())}` : base;
  }
}
