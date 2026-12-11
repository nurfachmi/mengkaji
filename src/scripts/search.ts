import MiniSearch from 'minisearch';
import { formatDateShort } from '../lib/format';
import { withBase } from '../lib/paths';
import { escapeHtml, fetchVideos, type ClientVideo } from './cards';

const form = document.querySelector<HTMLFormElement>('[data-search-form]');
const input = document.querySelector<HTMLInputElement>('[data-search-input]');
const resultsRoot = document.querySelector<HTMLElement>(
  '[data-search-results]',
);
const statusRoot = document.querySelector<HTMLElement>('[data-search-status]');
const intro = document.querySelector<HTMLElement>('[data-search-intro]');

interface SearchDocument {
  id: string;
  title: string;
  speaker: string;
  theme: string;
  subtopic: string;
  tags: string;
  description: string;
}

let videosPromise: Promise<ClientVideo[]> | null = null;
let indexPromise: Promise<MiniSearch<SearchDocument>> | null = null;
let debounceTimer: number | undefined;

function getVideos(): Promise<ClientVideo[]> {
  videosPromise ??= fetchVideos();
  return videosPromise;
}

async function getIndex(): Promise<MiniSearch<SearchDocument>> {
  if (indexPromise) return indexPromise;

  indexPromise = getVideos().then((videos) => {
    const index = new MiniSearch<SearchDocument>({
      fields: ['title', 'speaker', 'theme', 'subtopic', 'tags', 'description'],
      storeFields: ['id'],
      searchOptions: {
        boost: {
          title: 4,
          speaker: 2.6,
          theme: 2.2,
          subtopic: 2.4,
          tags: 1.6,
        },
        prefix: true,
        fuzzy: 0.2,
      },
    });

    index.addAll(
      videos.map((video) => ({
        id: video.id,
        title: video.title,
        speaker: [video.speaker.name, ...video.speaker.aliases].join(' '),
        theme: video.theme.name,
        subtopic: video.subtopic?.name ?? '',
        tags: video.tags.join(' '),
        description: video.description ?? '',
      })),
    );

    return index;
  });

  return indexPromise;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlight(text: string, query: string): string {
  const safe = escapeHtml(text);
  const terms = [...new Set(
    query
      .split(/\s+/)
      .map((term) => term.trim())
      .filter((term) => term.length > 1),
  )];

  if (terms.length === 0) return safe;

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  return safe.replace(pattern, '<mark>$1</mark>');
}

function resultMarkup(video: ClientVideo, query: string): string {
  const description = video.description
    ? video.description.length > 190
      ? `${video.description.slice(0, 187)}...`
      : video.description
    : '';

  return `
    <article class="search-result">
      <a class="search-result-thumb" href="${escapeHtml(video.path)}" tabindex="-1" aria-hidden="true">
        <img src="${escapeHtml(video.thumb)}" alt="" width="320" height="180" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${escapeHtml(withBase('/placeholder-video.svg'))}'" />
        ${video.duration ? `<span class="video-duration">${escapeHtml(video.duration)}</span>` : ''}
      </a>
      <div class="search-result-copy">
        <h2 class="search-result-title"><a href="${escapeHtml(video.path)}">${highlight(video.title, query)}</a></h2>
        <div class="search-result-meta">
          <span>${escapeHtml(video.speaker.name)}</span>
          <span aria-hidden="true">·</span>
          <a class="chip" href="${escapeHtml(video.theme.path)}">${escapeHtml(video.theme.name)}</a>
          ${
            video.subtopic
              ? `<a class="chip" href="${escapeHtml(video.theme.path)}#subtopic-${escapeHtml(video.subtopic.slug)}">${escapeHtml(video.subtopic.name)}</a>`
              : ''
          }
          ${video.date ? `<span>${escapeHtml(formatDateShort(video.date))}</span>` : ''}
        </div>
        ${description ? `<p class="search-result-desc">${highlight(description, query)}</p>` : ''}
      </div>
    </article>
  `;
}

function setStatus(message: string): void {
  if (statusRoot) statusRoot.textContent = message;
}

function clearResults(): void {
  if (resultsRoot) resultsRoot.innerHTML = '';
  if (intro) intro.hidden = false;
  setStatus('');
}

function updateUrl(query: string): void {
  const url = new URL(window.location.href);
  if (query) {
    url.searchParams.set('q', query);
  } else {
    url.searchParams.delete('q');
  }
  window.history.replaceState(null, '', url);
}

async function runSearch(query: string): Promise<void> {
  if (!resultsRoot) return;

  const normalized = query.trim();

  if (normalized.length < 2) {
    clearResults();
    updateUrl('');
    return;
  }

  updateUrl(normalized);
  if (intro) intro.hidden = true;
  setStatus('Mencari...');

  try {
    const [index, catalog] = await Promise.all([getIndex(), getVideos()]);
    const byId = new Map(catalog.map((video) => [video.id, video]));
    const matches = index
      .search(normalized)
      .map((result) => byId.get(String(result.id)))
      .filter((video): video is ClientVideo => Boolean(video))
      .slice(0, 24);

    if (matches.length === 0) {
      resultsRoot.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">?</div>
          <p class="empty-state-title">Belum ada yang cocok</p>
          <p class="empty-state-desc">Coba kata yang lebih umum, nama penceramah, atau tema seperti "tauhid" dan "keluarga".</p>
        </div>
      `;
      setStatus(`Tidak ada hasil untuk "${normalized}".`);
      return;
    }

    resultsRoot.innerHTML = matches
      .map((video) => resultMarkup(video, normalized))
      .join('');
    setStatus(
      `${matches.length} hasil untuk "${normalized}"${matches.length === 24 ? ' (menampilkan 24 teratas)' : ''}.`,
    );
  } catch {
    resultsRoot.innerHTML = `
      <div class="empty-state">
        <p class="empty-state-title">Pencarian tidak bisa dimuat</p>
        <p class="empty-state-desc">Periksa koneksi internet lalu coba lagi.</p>
      </div>
    `;
    setStatus('');
  }
}

form?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (debounceTimer) window.clearTimeout(debounceTimer);
  void runSearch(input?.value ?? '');
});

input?.addEventListener('input', () => {
  if (debounceTimer) window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => {
    void runSearch(input.value);
  }, 180);
});

input?.addEventListener('focus', () => {
  if (input.value.trim().length >= 2) {
    void getIndex().catch(() => {});
  }
});

const initialQuery = new URL(window.location.href).searchParams.get('q') ?? '';
if (input && initialQuery) {
  input.value = initialQuery;
  void runSearch(initialQuery);
} else {
  clearResults();
}
