import { formatClock, formatDateShort } from '../lib/format';
import { withBase } from '../lib/paths';
import type { ProgressEntry } from './library';

export interface ClientVideo {
  id: string;
  title: string;
  path: string;
  thumb: string;
  thumbLarge: string;
  date?: string;
  duration?: string;
  description?: string;
  tags: string[];
  speaker: {
    name: string;
    slug: string;
    path: string;
    aliases: string[];
  };
  theme: {
    name: string;
    slug: string;
    path: string;
  };
  subtopic?: {
    name: string;
    slug: string;
  } | null;
}

export interface CatalogPayload {
  videos: ClientVideo[];
}

export async function fetchVideos(): Promise<ClientVideo[]> {
  const response = await fetch(withBase('/katalog.json'), {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Katalog tidak bisa dimuat.');
  }

  const payload = (await response.json()) as CatalogPayload;
  return Array.isArray(payload.videos) ? payload.videos : [];
}

export function escapeHtml(value: string): string {
  const replacements: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };

  return value.replace(/[&<>"']/g, (character) => replacements[character]);
}

function durationBadge(duration?: string): string {
  if (!duration) return '';
  return `<span class="video-duration">${escapeHtml(duration)}</span>`;
}

const fallbackThumb = withBase('/placeholder-video.svg');

function thumbImage(src: string): string {
  return `<img src="${escapeHtml(src)}" alt="" width="320" height="180" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${escapeHtml(fallbackThumb)}'" />`;
}

export function compactVideoHtml(
  video: ClientVideo,
  progress?: ProgressEntry,
): string {
  const percent = progress?.duration
    ? Math.min(100, Math.round((progress.position / progress.duration) * 100))
    : 0;

  return `
    <a class="compact-video" href="${escapeHtml(video.path)}">
      <span class="compact-thumb">
        ${thumbImage(video.thumb)}
        ${durationBadge(video.duration)}
        ${
          percent > 0
            ? `<span class="video-progress"><span style="width:${percent}%"></span></span>`
            : ''
        }
      </span>
      <span>
        <span class="compact-title">${escapeHtml(video.title)}</span>
        <span class="compact-meta">${escapeHtml(video.speaker.name)}</span>
      </span>
    </a>
  `;
}

export function libraryItemHtml(
  video: ClientVideo,
  progress: ProgressEntry | undefined,
  mode: 'continue' | 'watchlist',
): string {
  const percent = progress?.duration
    ? Math.min(100, Math.round((progress.position / progress.duration) * 100))
    : 0;

  const progressBlock =
    mode === 'continue' && progress
      ? `
        <div class="library-progress">
          <div class="progress-track"><span style="width:${percent}%"></span></div>
          <div class="library-progress-label">
            ${escapeHtml(formatClock(progress.position))} dari ${escapeHtml(
              progress.duration > 0 ? formatClock(progress.duration) : 'durasi tidak diketahui',
            )}
          </div>
        </div>
      `
      : '';

  const removeAttribute =
    mode === 'watchlist'
      ? `data-remove-watchlist="${escapeHtml(video.id)}"`
      : `data-remove-progress="${escapeHtml(video.id)}"`;

  const removeLabel =
    mode === 'watchlist' ? 'Hapus dari daftar' : 'Hapus';

  return `
    <article class="library-item" data-video-id="${escapeHtml(video.id)}">
      <a class="library-thumb" href="${escapeHtml(video.path)}" tabindex="-1" aria-hidden="true">
        ${thumbImage(video.thumb)}
        ${durationBadge(video.duration)}
      </a>
      <div class="library-info">
        <h3 class="library-title"><a href="${escapeHtml(video.path)}">${escapeHtml(video.title)}</a></h3>
        <div class="library-meta">
          <span>${escapeHtml(video.speaker.name)}</span>
          <span aria-hidden="true">·</span>
          <a class="chip" href="${escapeHtml(video.theme.path)}">${escapeHtml(video.theme.name)}</a>
          ${
            video.date
              ? `<span>${escapeHtml(formatDateShort(video.date))}</span>`
              : ''
          }
        </div>
        ${progressBlock}
      </div>
      <div class="library-actions">
        <a class="button button--soft button--small" href="${escapeHtml(video.path)}">
          ${mode === 'continue' ? 'Lanjutkan' : 'Tonton'}
        </a>
        <button class="button button--ghost button--small" type="button" ${removeAttribute}>
          ${removeLabel}
        </button>
      </div>
    </article>
  `;
}
