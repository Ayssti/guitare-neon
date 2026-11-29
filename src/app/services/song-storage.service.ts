import { Injectable } from '@angular/core';
import { Song } from '../models/music.models';

const STORAGE_KEY = 'guitare_neon_songs_v1';

const DEFAULT_SONGS: Song[] = [
  {
    id: 'autumn-leaves',
    title: 'Autumn Leaves (Les Feuilles Mortes)',
    artist: 'Joseph Kosma — Standard Jazz',
    category: 'Jazz',
    bpm: 112,
    timeSignature: 4,
    defaultKeyRoot: 'G',
    defaultScaleId: 'major',
    measures: [
      { id: 'm1', chord: 'Am7', beats: 4, keyRoot: 'G', keyScaleId: 'major', section: 'A (Sol Majeur)' },
      { id: 'm2', chord: 'D7', beats: 4 },
      { id: 'm3', chord: 'Gmaj7', beats: 4 },
      { id: 'm4', chord: 'Cmaj7', beats: 4 },
      { id: 'm5', chord: 'F#m7b5', beats: 4, keyRoot: 'E', keyScaleId: 'harmonic_minor', section: 'Modulation Mi Mineur' },
      { id: 'm6', chord: 'B7', beats: 4 },
      { id: 'm7', chord: 'Em', beats: 4, keyRoot: 'E', keyScaleId: 'natural_minor' },
      { id: 'm8', chord: 'Em', beats: 4 }
    ]
  },
  {
    id: 'blues-in-a',
    title: 'Blues 12 Mesures en La',
    artist: 'Standard Blues',
    category: 'Blues',
    bpm: 96,
    timeSignature: 4,
    defaultKeyRoot: 'A',
    defaultScaleId: 'blues',
    measures: [
      { id: 'b1', chord: 'A7', beats: 4, keyRoot: 'A', keyScaleId: 'blues', section: 'Grille I - IV - V' },
      { id: 'b2', chord: 'D7', beats: 4 },
      { id: 'b3', chord: 'A7', beats: 4 },
      { id: 'b4', chord: 'A7', beats: 4 },
      { id: 'b5', chord: 'D7', beats: 4, keyRoot: 'A', keyScaleId: 'pentatonic_minor' },
      { id: 'b6', chord: 'D7', beats: 4 },
      { id: 'b7', chord: 'A7', beats: 4 },
      { id: 'b8', chord: 'A7', beats: 4 },
      { id: 'b9', chord: 'E7', beats: 4, keyRoot: 'A', keyScaleId: 'mixolydian', section: 'Turnaround' },
      { id: 'b10', chord: 'D7', beats: 4 },
      { id: 'b11', chord: 'A7', beats: 4 },
      { id: 'b12', chord: 'E7', beats: 4 }
    ]
  },
  {
    id: 'pop-modulation',
    title: 'Pop-Rock avec Modulation (+1 Ton)',
    artist: 'Exemple Pédagogique',
    category: 'Pop / Rock',
    bpm: 118,
    timeSignature: 4,
    defaultKeyRoot: 'C',
    defaultScaleId: 'major',
    measures: [
      { id: 'p1', chord: 'C', beats: 4, keyRoot: 'C', keyScaleId: 'major', section: 'Couplet (Do Majeur)' },
      { id: 'p2', chord: 'G', beats: 4 },
      { id: 'p3', chord: 'Am', beats: 4 },
      { id: 'p4', chord: 'F', beats: 4 },
      { id: 'p5', chord: 'D', beats: 4, keyRoot: 'D', keyScaleId: 'major', section: 'Refrain Modulé (Ré Majeur)' },
      { id: 'p6', chord: 'A', beats: 4 },
      { id: 'p7', chord: 'Bm', beats: 4 },
      { id: 'p8', chord: 'G', beats: 4 }
    ]
  }
];

@Injectable({ providedIn: 'root' })
export class SongStorageService {
  loadSongs(): Song[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SONGS);
      const parsed = JSON.parse(raw) as Song[];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : structuredClone(DEFAULT_SONGS);
    } catch {
      return structuredClone(DEFAULT_SONGS);
    }
  }

  saveSongs(songs: Song[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
    } catch {
      // Ignore quota errors
    }
  }

  resetDefaults(): Song[] {
    const defaults = structuredClone(DEFAULT_SONGS);
    this.saveSongs(defaults);
    return defaults;
  }
}
