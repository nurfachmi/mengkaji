import { describe, expect, it } from 'vitest';
import {
  dateSchema,
  extractYouTubeId,
  speakerSchema,
  themeSchema,
  videoSchema,
} from './schema';

describe('extractYouTubeId', () => {
  it('menerima ID 11 karakter', () => {
    expect(extractYouTubeId('abcdefghijk')).toBe('abcdefghijk');
  });

  it('menerima berbagai bentuk tautan YouTube', () => {
    expect(extractYouTubeId('https://youtu.be/abcdefghijk')).toBe('abcdefghijk');
    expect(extractYouTubeId('https://www.youtube.com/watch?v=abcdefghijk')).toBe(
      'abcdefghijk',
    );
    expect(
      extractYouTubeId('https://youtube.com/shorts/abcdefghijk?feature=share'),
    ).toBe('abcdefghijk');
    expect(extractYouTubeId('https://www.youtube.com/live/abcdefghijk')).toBe(
      'abcdefghijk',
    );
    expect(extractYouTubeId('https://www.youtube-nocookie.com/embed/abcdefghijk')).toBe(
      'abcdefghijk',
    );
  });

  it('menolak tautan yang bukan video', () => {
    expect(extractYouTubeId('https://www.youtube.com/@channel')).toBeNull();
    expect(extractYouTubeId('https://example.com/watch?v=abcdefghijk')).toBeNull();
    expect(extractYouTubeId('bukan-id')).toBeNull();
    expect(extractYouTubeId('https://youtu.be/terlalupendek')).toBeNull();
  });
});

describe('schema video', () => {
  it('menormalkan tautan YouTube menjadi ID', () => {
    const parsed = videoSchema.parse({
      title: 'Kajian contoh',
      youtube: 'https://youtu.be/abcdefghijk',
    });

    expect(parsed.youtube).toBe('abcdefghijk');
    expect(parsed.tags).toEqual([]);
    expect(parsed.featured).toBe(false);
  });

  it('menerima tanggal YAML yang sudah menjadi objek Date', () => {
    const parsed = dateSchema.parse(new Date('2025-03-17T00:00:00Z'));
    expect(parsed).toBe('2025-03-17');
  });

  it('menolak tanggal yang tidak valid', () => {
    expect(dateSchema.safeParse('2025-02-30').success).toBe(false);
    expect(dateSchema.safeParse('17-03-2025').success).toBe(false);
  });

  it('menolak kolom yang tidak dikenal', () => {
    const result = videoSchema.safeParse({
      title: 'Kajian contoh',
      youtube: 'abcdefghijk',
      typo: true,
    });
    expect(result.success).toBe(false);
  });

  it('menerima subtema dengan slug yang valid', () => {
    const parsed = videoSchema.parse({
      title: 'Tafsir Adh-Dhuha',
      youtube: 'abcdefghijk',
      subtopic: 'adh-dhuha',
    });
    expect(parsed.subtopic).toBe('adh-dhuha');
  });

  it('menolak subtema dengan slug tidak valid', () => {
    const result = videoSchema.safeParse({
      title: 'Tafsir Adh-Dhuha',
      youtube: 'abcdefghijk',
      subtopic: 'Adh Dhuha',
    });
    expect(result.success).toBe(false);
  });
});

describe('schema tema', () => {
  it('menerima daftar subtema', () => {
    const parsed = themeSchema.parse({
      name: 'Tafsir',
      subtopics: {
        'adh-dhuha': { name: 'Surah Adh-Dhuha', order: 10 },
      },
    });

    expect(parsed.subtopics['adh-dhuha']?.name).toBe('Surah Adh-Dhuha');
  });

  it('memberi daftar subtema kosong secara default', () => {
    const parsed = themeSchema.parse({ name: 'Fikih' });
    expect(parsed.subtopics).toEqual({});
  });
});

describe('schema penceramah', () => {
  it('menerima tema kosong dan uncategorized', () => {
    const parsed = speakerSchema.parse({
      name: 'Ustadz Contoh',
      themes: {},
      uncategorized: [
        { title: 'Tanya jawab', youtube: 'https://youtu.be/abcdefghijk' },
      ],
    });

    expect(parsed.themes).toEqual({});
    expect(parsed.uncategorized).toHaveLength(1);
  });

  it('menolak penceramah tanpa nama', () => {
    expect(speakerSchema.safeParse({ themes: {} }).success).toBe(false);
  });
});
