import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Song } from '../../models/music.models';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-song-library',
  imports: [FormsModule],
  templateUrl: './song-library.component.html',
  styleUrl: './song-library.component.scss'
})
export class SongLibraryComponent {
  readonly i18n = inject(I18nService);
  readonly songs = input.required<Song[]>();
  readonly selectedSongId = input<string>('');
  readonly isAnalyzing = input<boolean>(false);

  readonly closed = output<void>();
  readonly selectSong = output<string>();
  readonly createSong = output<void>();
  readonly importMp3 = output<Event>();
  readonly importJson = output<Event>();
  readonly exportJson = output<void>();
  readonly toggleFavorite = output<string>();
  readonly moveSong = output<{ id: string; direction: -1 | 1 }>();
  readonly duplicateSong = output<string>();
  readonly deleteSong = output<string>();
  readonly updateMeta = output<{ id: string; title: string; artist: string; category: string }>();

  readonly searchQuery = signal<string>('');
  readonly activeFilter = signal<string>('all'); // 'all' | 'favorites' | 'mp3' | category
  readonly editingId = signal<string | null>(null);
  readonly confirmDeleteId = signal<string | null>(null);

  editTitle = '';
  editArtist = '';
  editCategory = '';

  readonly categorySuggestions = ['Pop / Rock', 'Jazz', 'Blues', 'Metal', 'Acoustique', 'Perso'];

  readonly categories = computed<string[]>(() => {
    const set = new Set<string>();
    for (const s of this.songs()) {
      const cat = s.category?.trim();
      if (cat) set.add(cat);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  readonly filteredSongs = computed<Song[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const filter = this.activeFilter();
    return this.songs().filter(s => {
      if (filter === 'favorites' && !s.favorite) return false;
      if (filter === 'mp3' && !s.audioTrackId) return false;
      if (filter !== 'all' && filter !== 'favorites' && filter !== 'mp3') {
        if ((s.category?.trim() || '') !== filter) return false;
      }
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q)
      );
    });
  });

  startEdit(song: Song): void {
    if (this.editingId() === song.id) {
      this.editingId.set(null);
      return;
    }
    this.confirmDeleteId.set(null);
    this.editingId.set(song.id);
    this.editTitle = song.title;
    this.editArtist = song.artist;
    this.editCategory = song.category || '';
  }

  saveEdit(id: string): void {
    this.updateMeta.emit({
      id,
      title: this.editTitle.trim() || 'Sans titre',
      artist: this.editArtist.trim() || 'Artiste',
      category: this.editCategory.trim()
    });
    this.editingId.set(null);
  }

  requestDelete(id: string): void {
    if (this.confirmDeleteId() === id) {
      this.deleteSong.emit(id);
      this.confirmDeleteId.set(null);
    } else {
      this.confirmDeleteId.set(id);
    }
  }
}
