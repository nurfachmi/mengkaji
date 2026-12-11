import { compactVideoHtml, fetchVideos } from './cards';
import { getContinueIds, getProgress } from './library';

const section = document.querySelector<HTMLElement>('[data-continue-section]');
const list = document.querySelector<HTMLElement>('[data-continue-list]');

if (section && list) {
  const ids = getContinueIds().slice(0, 4);

  if (ids.length > 0) {
    fetchVideos()
      .then((videos) => {
        const byId = new Map(videos.map((video) => [video.id, video]));
        const html = ids
          .map((id) => {
            const video = byId.get(id);
            if (!video) return '';
            return compactVideoHtml(video, getProgress(id));
          })
          .join('');

        if (!html) return;
        list.innerHTML = html;
        section.hidden = false;
      })
      .catch(() => {
        // Bagian lanjutkan menonton bersifat opsional; diamkan kalau gagal.
      });
  }
}
