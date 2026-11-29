import { Injectable } from '@angular/core';
import { Song } from '../models/music.models';

const STORAGE_KEY = 'guitare_neon_songs_v1';
const MIGRATION_KEY = 'guitare_neon_no_defaults_v2';
const LEGACY_DEMO_IDS = new Set(['autumn-leaves', 'blues-in-a', 'pop-modulation']);

@Injectable({ providedIn: 'root' })
export class SongStorageService {
  loadSongs(): Song[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(MIGRATION_KEY, '1');
        return [];
      }
      const parsed = JSON.parse(raw) as Song[];
      if (!Array.isArray(parsed)) return [];

      // Migration unique : retire les 3 morceaux d'exemple pré-chargés tout en conservant les morceaux de l'utilisateur
      if (!localStorage.getItem(MIGRATION_KEY)) {
        const cleaned = parsed.filter(s => !LEGACY_DEMO_IDS.has(s.id));
        this.saveSongs(cleaned);
        localStorage.setItem(MIGRATION_KEY, '1');
        return cleaned;
      }

      return parsed;
    } catch {
      return [];
    }
  }

  saveSongs(songs: Song[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
    } catch {
      // Ignore quota errors
    }
  }
}
