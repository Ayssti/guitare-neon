import {
  getState,
  patchState,
  signalStoreFeature,
  type,
  watchState,
  withHooks,
  withMethods
} from '@ngrx/signals';

export interface StorageSyncConfig<State extends object> {
  /** Storage key used to persist the selected state slice as JSON. */
  key: string;
  /** Selects the subset of state properties to persist. Defaults to the entire state. */
  select?: (state: State) => Partial<State>;
  /** Custom serializer. Defaults to `JSON.stringify`. */
  stringify?: (state: Partial<State>) => string;
  /** Custom deserializer. Defaults to `JSON.parse`. */
  parse?: (raw: string) => Partial<State>;
  /** Optional one-time migration reader when `key` is not yet present in storage. */
  readLegacy?: (storage: Storage) => Partial<State> | null;
  /** Storage backend factory. Defaults to `() => localStorage`. */
  storage?: () => Storage;
  /** Automatically read on init and write on state changes. Defaults to `true`. */
  autoSync?: boolean;
}

/**
 * Reusable NgRx SignalStore feature that synchronizes a selected slice of store state
 * with `localStorage` (or `sessionStorage`) using `watchState` and `withHooks`.
 */
export function withStorageSync<State extends object>(config: StorageSyncConfig<State>) {
  const {
    key,
    select = (state: State) => state,
    stringify = JSON.stringify,
    parse = (raw: string) => JSON.parse(raw) as Partial<State>,
    readLegacy,
    storage: storageFactory = () => localStorage,
    autoSync = true
  } = config;

  const getSafeStorage = (): Storage | null => {
    try {
      return typeof window !== 'undefined' ? storageFactory() : null;
    } catch {
      return null;
    }
  };

  return signalStoreFeature(
    type<{ state: State }>(),
    withMethods(store => ({
      readFromStorage(): void {
        const storage = getSafeStorage();
        if (!storage) return;
        try {
          const raw = storage.getItem(key);
          if (raw) {
            const parsed = parse(raw);
            if (parsed && typeof parsed === 'object') {
              patchState(store, parsed);
              return;
            }
          }
          if (readLegacy) {
            const legacy = readLegacy(storage);
            if (legacy && Object.keys(legacy).length > 0) {
              patchState(store, legacy);
            }
          }
        } catch {
          // Ignore malformed or restricted storage
        }
      },

      writeToStorage(): void {
        const storage = getSafeStorage();
        if (!storage) return;
        try {
          const slice = select(getState(store));
          storage.setItem(key, stringify(slice));
        } catch {
          // Ignore quota or privacy mode errors
        }
      },

      clearStorage(): void {
        const storage = getSafeStorage();
        if (!storage) return;
        try {
          storage.removeItem(key);
        } catch {
          // Ignore storage errors
        }
      }
    })),
    withHooks({
      onInit(store) {
        if (!autoSync) return;
        store.readFromStorage();
        let lastSerialized: string | null = null;
        watchState(store, state => {
          const storage = getSafeStorage();
          if (!storage) return;
          try {
            const serialized = stringify(select(state));
            if (serialized !== lastSerialized) {
              lastSerialized = serialized;
              storage.setItem(key, serialized);
            }
          } catch {
            // Ignore storage errors
          }
        });
      }
    })
  );
}
