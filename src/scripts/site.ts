import {
  getThemePreference,
  getWatchlistIds,
  setThemePreference,
  subscribeLibrary,
  toggleWatchlist,
  type ThemePreference,
} from './library';

const THEME_MEDIA = '(prefers-color-scheme: dark)';

function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference === 'system') {
    return window.matchMedia(THEME_MEDIA).matches ? 'dark' : 'light';
  }
  return preference;
}

function applyTheme(preference: ThemePreference): void {
  const resolved = resolveTheme(preference);
  const root = document.documentElement;

  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;

  for (const toggle of document.querySelectorAll<HTMLElement>(
    '[data-theme-toggle]',
  )) {
    toggle.setAttribute(
      'aria-label',
      resolved === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap',
    );
    toggle.setAttribute('title', resolved === 'dark' ? 'Mode terang' : 'Mode gelap');
  }
}

function initTheme(): void {
  applyTheme(getThemePreference());

  const media = window.matchMedia(THEME_MEDIA);
  const onSystemChange = () => {
    if (getThemePreference() === 'system') {
      applyTheme('system');
    }
  };

  media.addEventListener('change', onSystemChange);

  document.addEventListener('click', (event) => {
    const button = (event.target as Element | null)?.closest<HTMLElement>(
      '[data-theme-toggle]',
    );
    if (!button) return;

    const current = resolveTheme(getThemePreference());
    const next: ThemePreference = current === 'dark' ? 'light' : 'dark';
    setThemePreference(next);
    applyTheme(next);
  });
}

function initMenu(): void {
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-mobile-nav]');
  if (!toggle || !menu) return;

  const setOpen = (open: boolean) => {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute(
      'aria-label',
      open ? 'Tutup menu navigasi' : 'Buka menu navigasi',
    );
  };

  setOpen(false);

  toggle.addEventListener('click', () => {
    setOpen(menu.hasAttribute('hidden'));
  });

  menu.addEventListener('click', (event) => {
    if ((event.target as Element | null)?.closest('a')) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 860 && !menu.hidden) {
      setOpen(false);
    }
  });
}

let toastTimer: number | undefined;

export function showToast(message: string): void {
  let toast = document.querySelector<HTMLElement>('#toast');

  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.append(toast);
  }

  toast.textContent = message;
  toast.classList.add('is-visible');

  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast?.classList.remove('is-visible');
  }, 2800);
}

function summarize(title: string): string {
  return title.length > 64 ? `${title.slice(0, 61)}...` : title;
}

function syncWatchlistUi(): void {
  const savedIds = new Set(getWatchlistIds());

  for (const button of document.querySelectorAll<HTMLButtonElement>(
    '[data-watchlist-id]',
  )) {
    const id = button.dataset.watchlistId;
    if (!id) continue;

    const saved = savedIds.has(id);
    const title = button.dataset.watchlistTitle ?? 'video ini';

    button.classList.toggle('is-saved', saved);
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute(
      'aria-label',
      saved
        ? `Hapus "${title}" dari daftar tonton`
        : `Simpan "${title}" ke daftar tonton`,
    );

    const label = button.querySelector<HTMLElement>('[data-watchlist-label]');
    if (label) {
      label.textContent = saved ? 'Tersimpan' : 'Simpan';
    }
  }

  const watchlistCount = savedIds.size;
  const badges = document.querySelectorAll<HTMLElement>('[data-watchlist-count]');

  for (const badge of badges) {
    badge.textContent = String(watchlistCount);
    badge.hidden = watchlistCount === 0;
  }
}

function initWatchlist(): void {
  syncWatchlistUi();

  document.addEventListener('click', (event) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>(
      '[data-watchlist-id]',
    );
    if (!button) return;

    event.preventDefault();
    const id = button.dataset.watchlistId;
    if (!id) return;

    const title = button.dataset.watchlistTitle ?? 'Video';
    const saved = toggleWatchlist(id);
    syncWatchlistUi();

    showToast(
      saved
        ? `"${summarize(title)}" masuk daftar tonton.`
        : `"${summarize(title)}" dihapus dari daftar tonton.`,
    );
  });

  subscribeLibrary(syncWatchlistUi);
}

function initHeaderScroll(): void {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  if (!header) return;

  const sync = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };

  sync();
  window.addEventListener('scroll', sync, { passive: true });
}

function init(): void {
  initTheme();
  initMenu();
  initWatchlist();
  initHeaderScroll();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
