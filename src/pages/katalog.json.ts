import type { APIRoute } from 'astro';
import { getCatalog } from '../lib/catalog';
import { withBase } from '../lib/paths';

export const prerender = true;

export const GET: APIRoute = async () => {
  const catalog = await getCatalog();

  const videos = catalog.videos.map((video) => ({
    id: video.id,
    title: video.title,
    path: withBase(video.path),
    thumb: video.thumb,
    thumbLarge: video.thumbLarge,
    date: video.date,
    duration: video.duration,
    description: video.description,
    tags: video.tags,
    speaker: {
      name: video.speaker.name,
      slug: video.speaker.slug,
      path: withBase(`/ustadz/${video.speaker.slug}/`),
      aliases: catalog.bySpeaker.get(video.speaker.slug)?.aliases ?? [],
    },
    theme: {
      name: video.theme.name,
      slug: video.theme.slug,
      path: withBase(video.theme.path),
    },
    subtopic: video.subtopic
      ? {
          name: video.subtopic.name,
          slug: video.subtopic.slug,
        }
      : null,
  }));

  return new Response(JSON.stringify({ videos }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
};
