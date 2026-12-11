import { describe, expect, it } from 'vitest';
import {
  buildCatalog,
  ContentError,
  UNCATEGORIZED_SLUG,
  type SpeakerSource,
  type ThemeSource,
} from './catalog-core';
import { speakerSchema, themeSchema } from './schema';

function theme(id: string, name: string, order = 10): ThemeSource {
  return { id, data: themeSchema.parse({ name, order }) };
}

function speaker(
  id: string,
  data: Parameters<typeof speakerSchema.parse>[0],
): SpeakerSource {
  return { id, data: speakerSchema.parse(data) };
}

describe('buildCatalog', () => {
  it('menggabungkan video, tema, dan penceramah', () => {
    const catalog = buildCatalog(
      [
        speaker('abdul-somad', {
          name: 'Ustadz Abdul Somad',
          themes: {
            tauhid: [
              {
                title: 'Kajian tauhid',
                youtube: 'https://youtu.be/abcdefghijk',
                date: '2025-01-10',
              },
            ],
          },
          uncategorized: [
            { title: 'Tanya jawab', youtube: 'https://youtu.be/klmnopqrstu' },
          ],
        }),
        speaker('adi-hidayat', {
          name: 'Ustadz Adi Hidayat',
          themes: {
            tauhid: [
              {
                title: 'Mengenal Allah',
                youtube: 'https://youtu.be/vwxyzABCDEF',
                date: '2025-02-10',
              },
            ],
          },
        }),
      ],
      [theme('tauhid', 'Tauhid', 10), theme('fikih', 'Fikih', 20)],
    );

    expect(catalog.stats.videos).toBe(3);
    expect(catalog.stats.speakers).toBe(2);
    expect(catalog.stats.themes).toBe(1);
    expect(catalog.populatedThemes.map((item) => item.slug)).toEqual([
      'tauhid',
      UNCATEGORIZED_SLUG,
    ]);
    expect(catalog.videos[0]?.title).toBe('Mengenal Allah');
    expect(catalog.uncategorizedTheme.videoCount).toBe(1);
    expect(catalog.bySpeaker.get('abdul-somad')?.videoCount).toBe(2);
  });

  it('menolak video yang sama di dua tempat', () => {
    expect(() =>
      buildCatalog(
        [
          speaker('ustadz-a', {
            name: 'Ustadz A',
            themes: {
              tauhid: [{ title: 'Kajian A', youtube: 'abcdefghijk' }],
            },
          }),
          speaker('ustadz-b', {
            name: 'Ustadz B',
            themes: {
              tauhid: [{ title: 'Kajian B', youtube: 'abcdefghijk' }],
            },
          }),
        ],
        [theme('tauhid', 'Tauhid')],
      ),
    ).toThrow(ContentError);
  });

  it('menolak tema yang belum terdaftar', () => {
    expect(() =>
      buildCatalog(
        [
          speaker('ustadz-a', {
            name: 'Ustadz A',
            themes: {
              'tema-asing': [{ title: 'Kajian', youtube: 'abcdefghijk' }],
            },
          }),
        ],
        [theme('tauhid', 'Tauhid')],
      ),
    ).toThrow(/belum terdaftar/);
  });

  it('menolak nama file yang bukan slug', () => {
    expect(() =>
      buildCatalog(
        [
          speaker('Ustadz-A', {
            name: 'Ustadz A',
            themes: {
              tauhid: [{ title: 'Kajian', youtube: 'abcdefghijk' }],
            },
          }),
        ],
        [theme('tauhid', 'Tauhid')],
      ),
    ).toThrow(/tidak valid/);
  });

  it('menolak tema khusus tanpa-tema', () => {
    expect(() =>
      buildCatalog([], [theme(UNCATEGORIZED_SLUG, 'Tanpa Tema')]),
    ).toThrow(/nama khusus/);
  });
});
