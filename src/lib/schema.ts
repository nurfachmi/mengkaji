import { z } from 'zod';

/**
 * Mengambil ID video YouTube dari berbagai bentuk tautan.
 * Mengembalikan null kalau tautan bukan video YouTube yang valid.
 */
export function extractYouTubeId(input: string): string | null {
  const value = input.trim();

  if (/^[A-Za-z0-9_-]{11}$/.test(value)) {
    return value;
  }

  let url: URL;
  try {
    url = new URL(value.startsWith('http') ? value : `https://${value}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  const allowedHosts = new Set([
    'youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtube-nocookie.com',
    'youtu.be',
  ]);

  if (!allowedHosts.has(host)) {
    return null;
  }

  let candidate: string | null = null;

  if (host === 'youtu.be') {
    candidate = url.pathname.split('/').filter(Boolean)[0] ?? null;
  } else {
    const queryId = url.searchParams.get('v');
    if (queryId) {
      candidate = queryId;
    } else {
      const parts = url.pathname.split('/').filter(Boolean);
      if (['embed', 'shorts', 'live', 'v'].includes(parts[0] ?? '')) {
        candidate = parts[1] ?? null;
      }
    }
  }

  if (!candidate || !/^[A-Za-z0-9_-]{11}$/.test(candidate)) {
    return null;
  }

  return candidate;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export const youtubeUrlSchema = z
  .string()
  .refine((value) => extractYouTubeId(value) !== null, {
    message:
      'Isi dengan tautan video YouTube (youtu.be/... atau watch?v=...) atau ID video 11 karakter.',
  })
  .transform((value) => extractYouTubeId(value) as string);

export const dateSchema = z
  .union([z.string(), z.date()])
  .transform((value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value))
  .refine(isValidDate, {
    message: 'Gunakan format tanggal YYYY-MM-DD, contoh 2025-03-17.',
  });

export const durationSchema = z
  .string()
  .regex(/^(?:\d{1,2}:)?\d{1,2}:\d{2}$/, {
    message: 'Gunakan format MM:SS atau HH:MM:SS, contoh 42:06 atau 1:12:40.',
  });

const subtopicSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      'Gunakan slug subtema huruf kecil dan tanda hubung, contoh adh-dhuha.',
  });

export const videoSchema = z
  .object({
    title: z.string().trim().min(3, 'Judul minimal 3 karakter.'),
    youtube: youtubeUrlSchema,
    date: dateSchema.optional(),
    duration: durationSchema.optional(),
    description: z.string().trim().optional(),
    tags: z.array(z.string().trim().min(1)).default([]),
    subtopic: subtopicSlugSchema.optional(),
    featured: z.boolean().default(false),
  })
  .strict();

export const subtopicSchema = z
  .object({
    name: z.string().trim().min(2, 'Nama subtema minimal 2 karakter.'),
    description: z.string().trim().optional(),
    order: z.number().int().nonnegative().default(100),
  })
  .strict();

const httpUrl = z
  .url('Tautan tidak valid.')
  .refine((value) => /^https?:\/\//i.test(value), {
    message: 'Gunakan tautan yang diawali http:// atau https://.',
  });

export const speakerLinksSchema = z
  .object({
    youtube: httpUrl.optional(),
    instagram: httpUrl.optional(),
    website: httpUrl.optional(),
  })
  .strict();

export const speakerSchema = z
  .object({
    name: z.string().trim().min(3, 'Nama penceramah minimal 3 karakter.'),
    aliases: z.array(z.string().trim().min(1)).default([]),
    photo: z
      .string()
      .trim()
      .refine((value) => value.startsWith('/'), {
        message: 'Foto harus memakai path yang diawali "/", contoh /images/speakers/nama.jpg.',
      })
      .optional(),
    bio: z.string().trim().optional(),
    links: speakerLinksSchema.optional(),
    themes: z.record(z.string(), z.array(videoSchema)).default({}),
    uncategorized: z.array(videoSchema).default([]),
  })
  .strict();

export const themeSchema = z
  .object({
    name: z.string().trim().min(2, 'Nama tema minimal 2 karakter.'),
    description: z.string().trim().optional(),
    order: z.number().int().nonnegative().default(100),
    subtopics: z.record(z.string(), subtopicSchema).default({}),
  })
  .strict();

export type SpeakerData = z.infer<typeof speakerSchema>;
export type ThemeData = z.infer<typeof themeSchema>;
export type SubtopicData = z.infer<typeof subtopicSchema>;
export type VideoData = z.infer<typeof videoSchema>;
