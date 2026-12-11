import { fetchVideos, libraryItemHtml, type ClientVideo } from './cards';
import {
  clearLibraryData,
  getContinueIds,
  getProgress,
  getWatchlistIds,
  removeFromWatchlist,
  removeProgress,
  subscribeLibrary,
} from './library';

type Tab = 'continue' | 'watchlist';

const tabs = document.querySelectorAll<HTMLButtonElement>('[data-lib-tab]');
const panels = document.querySelectorAll<HTMLElement>('[data-lib-panel]');
const lists = document.querySelectorAll<HTMLElement>('[data-lib-list]');
const emptyStates = document.querySelectorAll<HTMLElement>('[data-lib-empty]');
const counts = document.querySelectorAll<HTMLElement>('[data-lib-count]');
const clearButton = document.querySelector<HTMLButtonElement>(
  '[data-clear-library]',
);

let activeTab: Tab = 'continue';
let videosPromise: Promise<ClientVideo[]> | null = null;

function videos(): Promise<ClientVideo[]> {
  videosPromise ??= fetchVideos();
  return videosPromise;
}

function setTab(tab: Tab): void {
  activeTab = tab;

  for (const button of tabs) {
    const selected = button.dataset.libTab === tab;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  }

  for (const panel of panels) {
    panel.hidden = panel.dataset.libPanel !== tab;
  }
}

function emptyMarkup(tab: Tab): string {
  if (tab === 'continue') {
    return `
      <div class="empty-state">
        <div class="empty-state-icon" aria-hidden="true">▶</div>
        <p class="empty-state-title">Belum ada tontonan yang tersimpan</p>
        <p class="empty-state-desc">Buka salah satu kajian, lalu posisi terakhirmu akan muncul di sini agar bisa dilanjutkan kapan saja.</p>
        <a class="button button--soft button--small" href="${import.meta.env.BASE_URL}">Jelajahi kajian</a>
      </div>
    `;
  }

  return `
    <div class="empty-state">
      <div class="empty-state-icon" aria-hidden="true">☆</div>
      <p class="empty-state-title">Daftar tonton masih kosong</p>
      <p class="empty-state-desc">Tekan ikon simpan pada kartu kajian untuk menaruhnya di sini. Daftar ini tersimpan di perangkatmu sendiri.</p>
      <a class="button button--soft button--small" href="${import.meta.env.BASE_URL}ustadz/">Cari penceramah</a>
    </div>
  `;
}

async function render(): Promise<void> {
  const continueIds = getContinueIds();
  const watchlistIds = getWatchlistIds();

  for (const count of counts) {
    const tab = count.dataset.libCount as Tab;
    count.textContent = String(tab === 'continue' ? continueIds.length : watchlistIds.length);
  }

  const list = [...lists].find((node) => node.dataset.libList === activeTab);
  const empty = [...emptyStates].find(
    (node) => node.dataset.libEmpty === activeTab,
  );
  if (!list || !empty) return;

  if (clearButton) {
    clearButton.hidden = continueIds.length === 0 && watchlistIds.length === 0;
  }

  const ids = activeTab === 'continue' ? continueIds : watchlistIds;

  if (ids.length === 0) {
    list.innerHTML = '';
    empty.innerHTML = emptyMarkup(activeTab);
    empty.hidden = false;
    return;
  }

  try {
    const catalog = await videos();
    const byId = new Map(catalog.map((video) => [video.id, video]));

    const items = ids
      .map((id) => byId.get(id))
      .filter((video): video is ClientVideo => Boolean(video));

    if (items.length === 0) {
      list.innerHTML = '';
      empty.innerHTML = emptyMarkup(activeTab);
      empty.hidden = false;
      return;
    }

    list.innerHTML = items
      .map((video) =>
        libraryItemHtml(
          video,
          getProgress(video.id),
          activeTab === 'continue' ? 'continue' : 'watchlist',
        ),
      )
      .join('');
    empty.hidden = true;
  } catch {
    list.innerHTML = '';
    empty.innerHTML = `
      <div class="empty-state">
        <p class="empty-state-title">Katalog tidak bisa dimuat</p>
        <p class="empty-state-desc">Periksa koneksi internet, lalu muat ulang halaman ini.</p>
      </div>
    `;
    empty.hidden = false;
  }
}

const tabList = [...tabs];

for (const [index, button] of tabList.entries()) {
  button.addEventListener('click', () => {
    const tab = button.dataset.libTab as Tab | undefined;
    if (!tab) return;
    setTab(tab);
    window.history.replaceState(
      null,
      '',
      tab === 'watchlist' ? '#daftar-tonton' : '#lanjutkan',
    );
    void render();
  });

  button.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    const offset = event.key === 'ArrowRight' ? 1 : -1;
    const next = tabList[(index + offset + tabList.length) % tabList.length];
    next.focus();
    next.click();
  });
}

document.addEventListener('click', (event) => {
  const target = event.target as Element | null;

  const removeWatchlist = target?.closest<HTMLButtonElement>(
    '[data-remove-watchlist]',
  );
  if (removeWatchlist) {
    const id = removeWatchlist.dataset.removeWatchlist;
    if (id) removeFromWatchlist(id);
    return;
  }

  const removeHistory = target?.closest<HTMLButtonElement>(
    '[data-remove-progress]',
  );
  if (removeHistory) {
    const id = removeHistory.dataset.removeProgress;
    if (id) removeProgress(id);
  }
});

clearButton?.addEventListener('click', () => {
  const confirmed = window.confirm(
    'Hapus daftar tonton dan riwayat menonton di perangkat ini? Tindakan ini tidak bisa dibatalkan.',
  );
  if (!confirmed) return;
  clearLibraryData();
});

subscribeLibrary(() => {
  void render();
});

setTab(window.location.hash === '#daftar-tonton' ? 'watchlist' : 'continue');
void render();
