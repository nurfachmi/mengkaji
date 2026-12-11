export type ThemePreference = 'system' | 'light' | 'dark';

export interface ProgressEntry {
  position: number;
  duration: number;
  updatedAt: string;
  completed: boolean;
}

export interface LibraryState {
  version: 1;
  watchlist: string[];
  progress: Record<string, ProgressEntry>;
  recent: string[];
  prefs: {
    theme: ThemePreference;
  };
}

export const STORAGE_KEY = 'mengkaji:v1';
export const LIBRARY_EVENT = 'mengkaji:library';
export const PROGRESS_COMPLETE_RATIO = 0.95;

const MAX_RECENT = 20;
let memoryState = createEmptyState();
let storageAvailable = true;

function createEmptyState(): LibraryState {
  return {
    version: 1,
    watchlist: [],
    progress: {},
    recent: [],
    prefs: { theme: 'system' },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function uniqueStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is string => typeof item === 'string'))];
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

function sanitizeProgress(value: unknown): Record<string, ProgressEntry> {
  if (!isRecord(value)) return {};

  const result: Record<string, ProgressEntry> = {};

  for (const [id, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;

    const position = Number(raw.position);
    const duration = Number(raw.duration);
    if (!Number.isFinite(position) || !Number.isFinite(duration)) continue;

    result[id] = {
      position: Math.max(0, Math.round(position)),
      duration: Math.max(0, Math.round(duration)),
      updatedAt:
        typeof raw.updatedAt === 'string' && raw.updatedAt
          ? raw.updatedAt
          : new Date(0).toISOString(),
      completed: raw.completed === true,
    };
  }

  return result;
}

function sanitize(raw: unknown): LibraryState {
  const state = createEmptyState();
  if (!isRecord(raw)) return state;

  state.watchlist = uniqueStrings(raw.watchlist);
  state.recent = uniqueStrings(raw.recent).slice(0, MAX_RECENT);
  state.progress = sanitizeProgress(raw.progress);

  if (isRecord(raw.prefs) && isThemePreference(raw.prefs.theme)) {
    state.prefs.theme = raw.prefs.theme;
  }

  return state;
}

function writeState(state: LibraryState): void {
  memoryState = state;

  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }

  window.dispatchEvent(new CustomEvent(LIBRARY_EVENT));
}

export function loadLibrary(): LibraryState {
  if (typeof window === 'undefined') return memoryState;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return memoryState;

    const parsed = sanitize(JSON.parse(raw));
    memoryState = parsed;
    storageAvailable = true;
    return parsed;
  } catch {
    storageAvailable = false;
    return memoryState;
  }
}

export function updateLibrary(
  mutator: (state: LibraryState) => void,
): LibraryState {
  const state = loadLibrary();
  mutator(state);
  writeState(state);
  return state;
}

export function isStorageAvailable(): boolean {
  return storageAvailable;
}

export function subscribeLibrary(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const onLocalChange = () => listener();
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;

    if (!event.newValue) {
      memoryState = createEmptyState();
      listener();
      return;
    }

    try {
      memoryState = sanitize(JSON.parse(event.newValue));
    } catch {
      memoryState = createEmptyState();
    }
    listener();
  };

  window.addEventListener(LIBRARY_EVENT, onLocalChange);
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener(LIBRARY_EVENT, onLocalChange);
    window.removeEventListener('storage', onStorage);
  };
}

export function isInWatchlist(id: string): boolean {
  return loadLibrary().watchlist.includes(id);
}

export function getWatchlistIds(): string[] {
  return loadLibrary().watchlist;
}

export function getWatchlistCount(): number {
  return loadLibrary().watchlist.length;
}

export function toggleWatchlist(id: string): boolean {
  let saved = false;

  updateLibrary((state) => {
    const index = state.watchlist.indexOf(id);
    if (index >= 0) {
      state.watchlist.splice(index, 1);
      saved = false;
    } else {
      state.watchlist.unshift(id);
      saved = true;
    }
  });

  return saved;
}

export function removeFromWatchlist(id: string): void {
  updateLibrary((state) => {
    state.watchlist = state.watchlist.filter((item) => item !== id);
  });
}

export function recordRecent(id: string): void {
  updateLibrary((state) => {
    state.recent = [id, ...state.recent.filter((item) => item !== id)].slice(
      0,
      MAX_RECENT,
    );
  });
}

export function getProgress(id: string): ProgressEntry | undefined {
  return loadLibrary().progress[id];
}

export function saveProgress(
  id: string,
  position: number,
  duration: number,
): ProgressEntry | undefined {
  if (!Number.isFinite(position) || position < 0) return undefined;

  const safeDuration = Number.isFinite(duration) ? Math.max(0, duration) : 0;
  const completed =
    safeDuration > 0 && position / safeDuration >= PROGRESS_COMPLETE_RATIO;

  const entry: ProgressEntry = {
    position: Math.max(0, Math.round(position)),
    duration: Math.round(safeDuration),
    updatedAt: new Date().toISOString(),
    completed,
  };

  updateLibrary((state) => {
    state.progress[id] = entry;
  });

  return entry;
}

export function removeProgress(id: string): void {
  updateLibrary((state) => {
    delete state.progress[id];
  });
}

export function getContinueIds(): string[] {
  const state = loadLibrary();

  return Object.entries(state.progress)
    .filter(([, entry]) => {
      if (entry.completed) return false;
      if (entry.position < 5) return false;
      if (entry.duration > 0 && entry.position / entry.duration >= PROGRESS_COMPLETE_RATIO) {
        return false;
      }
      return true;
    })
    .sort((a, b) => Date.parse(b[1].updatedAt) - Date.parse(a[1].updatedAt))
    .map(([id]) => id);
}

export function getRecentIds(): string[] {
  return loadLibrary().recent;
}

export function progressRatio(entry: ProgressEntry): number {
  if (entry.duration <= 0) return 0;
  return Math.min(1, Math.max(0, entry.position / entry.duration));
}

export function getThemePreference(): ThemePreference {
  return loadLibrary().prefs.theme;
}

export function setThemePreference(theme: ThemePreference): void {
  updateLibrary((state) => {
    state.prefs.theme = theme;
  });
}

export function clearLibraryData(): void {
  updateLibrary((state) => {
    state.watchlist = [];
    state.progress = {};
    state.recent = [];
  });
}
