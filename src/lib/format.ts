const HONORIFICS = new Set([
  'ustadz',
  'ustadzah',
  'ustaz',
  'ustazah',
  'ust',
  'h',
  'hj',
  'dr',
  'prof',
  'kh',
  'lc',
  'ma',
  'm',
  'a',
  's',
  'ag',
]);

export function sortName(name: string): string {
  const cleaned = name
    .split(/\s+/)
    .filter((part) => !HONORIFICS.has(part.toLowerCase().replace(/[.,]/g, '')))
    .join(' ')
    .trim();

  return (cleaned || name).toLocaleLowerCase('id-ID');
}

export function initials(name: string): string {
  const parts = name
    .split(/\s+/)
    .map((part) => part.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((part) => part && !HONORIFICS.has(part.toLowerCase()));

  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Format detik menjadi 12:34 atau 1:02:03. */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Format tanggal ISO (YYYY-MM-DD) ke bahasa Indonesia. */
export function formatDate(value?: string): string {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatDateShort(value?: string): string {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

export function pluralKajian(value: number): string {
  return `${formatCount(value)} kajian`;
}

export function durationToSeconds(value?: string): number {
  if (!value) return 0;
  const parts = value.split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}
