import { Injectable } from '@angular/core';

const DB_NAME = 'guitare_neon_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'audio_tracks';

export interface StoredAudioTrack {
  id: string;
  blob: Blob;
  fileName: string;
  updatedAt: number;
}

@Injectable({ providedIn: 'root' })
export class AudioStorageService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private openDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Impossible d\'ouvrir IndexedDB'));
    });

    return this.dbPromise;
  }

  async saveAudio(id: string, blob: Blob, fileName: string): Promise<void> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredAudioTrack = {
        id,
        blob,
        fileName,
        updatedAt: Date.now()
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Erreur lors de la sauvegarde audio'));
    });
  }

  async getAudio(id: string): Promise<StoredAudioTrack | null> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(id);
      request.onsuccess = () => resolve((request.result as StoredAudioTrack | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error('Erreur lors de la lecture audio'));
    });
  }

  async deleteAudio(id: string): Promise<void> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Erreur lors de la suppression audio'));
    });
  }
}
