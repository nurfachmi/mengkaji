import { durationToSeconds, sortName } from './format';
import type { SpeakerData, ThemeData } from './schema';

export const UNCATEGORIZED_SLUG = 'tanpa-tema';
export const UNCATEGORIZED_NAME = 'Tanpa Tema';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class ContentError extends Error {
  constructor(public readonly issues: string[]) {
    super(issues.join('\n'));
    this.name = 'ContentError';
  }
}

export interface SpeakerSource {
  id: string;
  data: SpeakerData;
  file?: string;
}

export interface ThemeSource {
  id: string;
  data: ThemeData;
  file?: string;
}

export interface SpeakerRef {
  slug: string;
  name: string;
  photo?: string;
}

export interface ThemeRef {
  slug: string;
  name: string;
  path: string;
  isUncategorized: boolean;
}

export interface SubtopicRef {
  slug: string;
  name: string;
  description?: string;
  order: number;
}

export interface SubtopicSummary extends SubtopicRef {
  videoCount: number;
  videos: VideoRecord[];
}

export interface VideoRecord {
  id: string;
  title: string;
  date?: string;
  duration?: string;
  durationSeconds: number;
  description?: string;
  tags: string[];
  featured: boolean;
  speaker: SpeakerRef;
  theme: ThemeRef;
  subtopic: SubtopicRef | null;
  path: string;
  thumb: string;
  thumbLarge: string;
  order: number;
}

export interface ThemeGroup {
  theme: ThemeSummary;
  videos: VideoRecord[];
}

export interface SpeakerSummary {
  slug: string;
  name: string;
  aliases: string[];
  bio?: string;
  photo?: string;
  links?: SpeakerData['links'];
  path: string;
  videoCount: number;
  videos: VideoRecord[];
  themeGroups: ThemeGroup[];
  themeSlugs: string[];
}

export interface ThemeSummary {
  slug: string;
  name: string;
  description?: string;
  order: number;
  isUncategorized: boolean;
  path: string;
  videoCount: number;
  videos: VideoRecord[];
  subtopics: SubtopicSummary[];
  unassignedVideos: VideoRecord[];
  speakerCount: number;
}

export interface Catalog {
  speakers: SpeakerSummary[];
  themes: ThemeSummary[];
  populatedThemes: ThemeSummary[];
  videos: VideoRecord[];
  featured: VideoRecord[];
  latest: VideoRecord[];
  uncategorizedTheme: ThemeSummary;
  byVideoId: Map<string, VideoRecord>;
  bySpeaker: Map<string, SpeakerSummary>;
  byTheme: Map<string, ThemeSummary>;
  stats: {
    speakers: number;
    themes: number;
    videos: number;
  };
}

function speakerFile(source: SpeakerSource): string {
  return source.file ?? `content/speakers/${source.id}.yaml`;
}

function videoLocation(
  file: string,
  placement: string,
  index: number,
  title: string,
): string {
  return `${file} -> ${placement} -> video ke-${index + 1} ("${title}")`;
}

function thumbnail(id: string, size: 'mq' | 'hq' | 'maxres'): string {
  return `https://i.ytimg.com/vi/${id}/${size}default.jpg`;
}

function byNewest(a: VideoRecord, b: VideoRecord): number {
  const dateA = a.date ? Date.parse(a.date) : Number.NEGATIVE_INFINITY;
  const dateB = b.date ? Date.parse(b.date) : Number.NEGATIVE_INFINITY;

  if (dateA !== dateB) return dateB - dateA;
  return a.order - b.order;
}

function makeVideo(
  video: SpeakerData['uncategorized'][number],
  speaker: SpeakerRef,
  theme: ThemeRef,
  subtopic: SubtopicRef | null,
  order: number,
): VideoRecord {
  return {
    id: video.youtube,
    title: video.title,
    date: video.date,
    duration: video.duration,
    durationSeconds: durationToSeconds(video.duration),
    description: video.description,
    tags: video.tags,
    featured: video.featured,
    speaker,
    theme,
    subtopic,
    path: `/tonton/${video.youtube}/`,
    thumb: thumbnail(video.youtube, 'mq'),
    thumbLarge: thumbnail(video.youtube, 'maxres'),
    order,
  };
}

/**
 * Menggabungkan data penceramah dan tema menjadi katalog siap pakai.
 * Semua kesalahan konten dikumpulkan agar bisa ditampilkan sekaligus.
 */
export function buildCatalog(
  speakerSources: SpeakerSource[],
  themeSources: ThemeSource[],
): Catalog {
  const issues: string[] = [];
  const themeMap = new Map<string, ThemeSummary>();
  const speakerMap = new Map<string, SpeakerSummary>();
  const videoMap = new Map<string, VideoRecord>();
  const videoLocations = new Map<string, string>();

  for (const source of themeSources) {
    if (source.id === UNCATEGORIZED_SLUG) {
      issues.push(
        `Tema "${UNCATEGORIZED_SLUG}" adalah nama khusus dan tidak boleh didefinisikan di content/themes.yaml.`,
      );
      continue;
    }

    if (!SLUG_PATTERN.test(source.id)) {
      issues.push(
        `Tema "${source.id}" di ${source.file ?? 'content/themes.yaml'} memiliki nama yang tidak valid. Gunakan huruf kecil, angka, dan tanda hubung.`,
      );
      continue;
    }

    if (themeMap.has(source.id)) {
      issues.push(`Tema "${source.id}" didefinisikan lebih dari sekali.`);
      continue;
    }

    const subtopics: SubtopicSummary[] = [];

    for (const [subtopicSlug, subtopic] of Object.entries(
      source.data.subtopics,
    )) {
      if (!SLUG_PATTERN.test(subtopicSlug)) {
        issues.push(
          `Tema "${source.id}" -> subtema "${subtopicSlug}": nama subtema tidak valid. Gunakan huruf kecil, angka, dan tanda hubung.`,
        );
        continue;
      }

      subtopics.push({
        slug: subtopicSlug,
        name: subtopic.name,
        description: subtopic.description,
        order: subtopic.order,
        videoCount: 0,
        videos: [],
      });
    }

    subtopics.sort(
      (a, b) => a.order - b.order || a.name.localeCompare(b.name, 'id-ID'),
    );

    themeMap.set(source.id, {
      slug: source.id,
      name: source.data.name,
      description: source.data.description,
      order: source.data.order,
      isUncategorized: false,
      path: `/tema/${source.id}/`,
      videoCount: 0,
      videos: [],
      subtopics,
      unassignedVideos: [],
      speakerCount: 0,
    });
  }

  const uncategorizedTheme: ThemeSummary = {
    slug: UNCATEGORIZED_SLUG,
    name: UNCATEGORIZED_NAME,
    description:
      'Kajian yang belum dikelompokkan ke tema tertentu. Tetap bisa dicari dan ditonton.',
    order: 999,
    isUncategorized: true,
    path: `/tema/${UNCATEGORIZED_SLUG}/`,
    videoCount: 0,
    videos: [],
    subtopics: [],
    unassignedVideos: [],
    speakerCount: 0,
  };

  themeMap.set(UNCATEGORIZED_SLUG, uncategorizedTheme);

  let runningOrder = 0;

  for (const source of speakerSources) {
    const file = speakerFile(source);

    if (!SLUG_PATTERN.test(source.id)) {
      issues.push(
        `Nama file ${file} tidak valid. Gunakan huruf kecil, angka, dan tanda hubung, contoh: abdul-somad.yaml.`,
      );
      continue;
    }

    if (speakerMap.has(source.id)) {
      issues.push(`Penceramah dengan slug "${source.id}" muncul lebih dari sekali.`);
      continue;
    }

    const speaker: SpeakerSummary = {
      slug: source.id,
      name: source.data.name,
      aliases: source.data.aliases,
      bio: source.data.bio,
      photo: source.data.photo,
      links: source.data.links,
      path: `/ustadz/${source.id}/`,
      videoCount: 0,
      videos: [],
      themeGroups: [],
      themeSlugs: [],
    };

    const speakerRef: SpeakerRef = {
      slug: speaker.slug,
      name: speaker.name,
      photo: speaker.photo,
    };

    const placements: Array<{
      theme: ThemeSummary;
      themeKey: string;
      videos: SpeakerData['uncategorized'];
      placement: string;
    }> = [];

    for (const [themeKey, videos] of Object.entries(source.data.themes)) {
      if (themeKey === UNCATEGORIZED_SLUG || themeKey === 'uncategorized') {
        issues.push(
          `${file}: letakkan daftar "uncategorized" sejajar dengan "themes" (tanpa indentasi tambahan), bukan di dalam "themes".`,
        );
        continue;
      }

      const theme = themeMap.get(themeKey);
      if (!theme) {
        issues.push(
          `${file} -> tema "${themeKey}": tema belum terdaftar. Tambahkan "${themeKey}" ke content/themes.yaml atau gunakan kunci tema yang sudah ada.`,
        );
        continue;
      }

      if (videos.length > 0) {
        placements.push({
          theme,
          themeKey,
          videos,
          placement: `tema "${themeKey}"`,
        });
      }
    }

    if (source.data.uncategorized.length > 0) {
      placements.push({
        theme: uncategorizedTheme,
        themeKey: UNCATEGORIZED_SLUG,
        videos: source.data.uncategorized,
        placement: 'uncategorized',
      });
    }

    placements.sort((a, b) => a.theme.order - b.theme.order);

    for (const placement of placements) {
      const records: VideoRecord[] = [];
      const subtopicMap = new Map(
        placement.theme.subtopics.map((subtopic) => [subtopic.slug, subtopic]),
      );

      placement.videos.forEach((video, index) => {
        const location = videoLocation(
          file,
          placement.placement,
          index,
          video.title,
        );

        if (/^(.)\1{10}$/.test(video.youtube)) {
          issues.push(
            `${location}: ID video "${video.youtube}" masih berupa contoh. Ganti dengan ID video YouTube yang asli.`,
          );
          return;
        }

        const existingLocation = videoLocations.get(video.youtube);

        if (existingLocation) {
          issues.push(
            `Video YouTube "${video.youtube}" dipakai lebih dari sekali:\n  - ${existingLocation}\n  - ${location}\nSatu video hanya boleh muncul di satu tema dan satu penceramah.`,
          );
          return;
        }

        let subtopic: SubtopicSummary | undefined;

        if (video.subtopic) {
          if (placement.theme.isUncategorized) {
            issues.push(
              `${location}: video "uncategorized" tidak bisa memakai subtema. Pilih tema terlebih dahulu.`,
            );
            return;
          }

          subtopic = subtopicMap.get(video.subtopic);

          if (!subtopic) {
            issues.push(
              `${location}: subtema "${video.subtopic}" belum terdaftar di tema "${placement.themeKey}". Tambahkan subtema tersebut ke content/themes.yaml.`,
            );
            return;
          }
        }

        const subtopicRef: SubtopicRef | null = subtopic
          ? {
              slug: subtopic.slug,
              name: subtopic.name,
              description: subtopic.description,
              order: subtopic.order,
            }
          : null;

        const record = makeVideo(
          video,
          speakerRef,
          placement.theme,
          subtopicRef,
          runningOrder,
        );
        runningOrder += 1;

        videoLocations.set(video.youtube, location);
        videoMap.set(record.id, record);
        records.push(record);
        placement.theme.videos.push(record);
        placement.theme.videoCount += 1;
        speaker.videos.push(record);
        speaker.videoCount += 1;

        if (subtopic) {
          subtopic.videos.push(record);
          subtopic.videoCount += 1;
        } else {
          placement.theme.unassignedVideos.push(record);
        }
      });

      if (records.length > 0) {
        speaker.themeGroups.push({
          theme: placement.theme,
          videos: records,
        });
        speaker.themeSlugs.push(placement.themeKey);
      }
    }

    speaker.videos.sort(byNewest);
    for (const group of speaker.themeGroups) {
      group.videos.sort(byNewest);
    }

    speakerMap.set(speaker.slug, speaker);
  }

  const speakers = [...speakerMap.values()].sort((a, b) =>
    sortName(a.name).localeCompare(sortName(b.name), 'id-ID'),
  );

  const themes = [...themeMap.values()].sort((a, b) => {
    if (a.isUncategorized) return 1;
    if (b.isUncategorized) return -1;
    return a.order - b.order || a.name.localeCompare(b.name, 'id-ID');
  });

  for (const theme of themes) {
    theme.videos.sort(byNewest);
    theme.unassignedVideos.sort(byNewest);
    theme.videoCount = theme.videos.length;
    theme.speakerCount = new Set(theme.videos.map((video) => video.speaker.slug))
      .size;

    for (const subtopic of theme.subtopics) {
      subtopic.videos.sort(byNewest);
      subtopic.videoCount = subtopic.videos.length;
    }
  }

  const populatedThemes = themes.filter((theme) => theme.videoCount > 0);
  const videos = [...videoMap.values()].sort(byNewest);
  const featured = videos.filter((video) => video.featured);
  const latest = videos.slice(0, 8);

  const catalog: Catalog = {
    speakers,
    themes,
    populatedThemes,
    videos,
    featured,
    latest,
    uncategorizedTheme,
    byVideoId: videoMap,
    bySpeaker: speakerMap,
    byTheme: themeMap,
    stats: {
      speakers: speakers.length,
      themes: populatedThemes.filter((theme) => !theme.isUncategorized).length,
      videos: videos.length,
    },
  };

  if (issues.length > 0) {
    throw new ContentError(issues);
  }

  return catalog;
}
