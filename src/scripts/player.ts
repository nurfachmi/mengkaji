import { formatClock } from '../lib/format';
import {
  getProgress,
  recordRecent,
  removeProgress,
  saveProgress,
} from './library';

interface YouTubePlayer {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
}

interface YouTubeNamespace {
  Player: new (
    element: HTMLElement | string,
    options: Record<string, unknown>,
  ) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const PLAYING = 1;
const PAUSED = 2;
const ENDED = 0;

let apiPromise: Promise<YouTubeNamespace> | null = null;

function loadYouTubeApi(): Promise<YouTubeNamespace> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube API tidak tersedia.'));
      }
    };

    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => reject(new Error('Gagal memuat YouTube.'));
    document.head.append(script);
  });

  return apiPromise;
}

function initPlayer(root: HTMLElement): void {
  const videoId = root.dataset.videoId;
  if (!videoId) return;

  const videoTitle = root.dataset.videoTitle ?? 'Kajian';
  const saved = getProgress(videoId);
  let resumePosition =
    saved && !saved.completed && saved.position > 10 ? saved.position : 0;

  recordRecent(videoId);

  const resumeNote = document.querySelector<HTMLElement>('[data-resume-note]');
  const resumeTime = document.querySelector<HTMLElement>('[data-resume-time]');
  const resetButton =
    document.querySelector<HTMLButtonElement>('[data-resume-reset]');

  const showResumeNote = () => {
    if (!resumeNote || !resumeTime || resumePosition <= 10) return;
    resumeTime.textContent = formatClock(resumePosition);
    resumeNote.hidden = false;
  };

  const hideResumeNote = () => {
    if (resumeNote) resumeNote.hidden = true;
  };

  resetButton?.addEventListener('click', () => {
    resumePosition = 0;
    removeProgress(videoId);
    hideResumeNote();
    if (activePlayer) activePlayer.seekTo(0, true);
  });

  showResumeNote();

  let activePlayer: YouTubePlayer | null = null;
  let trackingTimer: number | undefined;

  const saveNow = (forceComplete = false) => {
    if (!activePlayer) return;

    try {
      const position = activePlayer.getCurrentTime();
      const duration = activePlayer.getDuration();
      if (!Number.isFinite(position) || !Number.isFinite(duration)) return;

      saveProgress(
        videoId,
        forceComplete ? duration : position,
        duration,
      );
    } catch {
      // Player bisa saja sudah dilepas saat halaman berpindah.
    }
  };

  const startTracking = () => {
    if (trackingTimer) return;
    trackingTimer = window.setInterval(() => saveNow(), 5000);
  };

  const stopTracking = () => {
    if (!trackingTimer) return;
    window.clearInterval(trackingTimer);
    trackingTimer = undefined;
  };

  const showFallback = () => {
    root.innerHTML = `<p class="player-fallback">Video tidak bisa dimuat di sini. <a href="https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}" target="_blank" rel="noopener noreferrer">Tonton langsung di YouTube</a>.</p>`;
  };

  const start = async () => {
    root.innerHTML = '<div class="yt-player-target"></div>';
    const target = root.querySelector<HTMLElement>('.yt-player-target');
    if (!target) return;

    try {
      const YT = await loadYouTubeApi();

      activePlayer = new YT.Player(target, {
        videoId,
        host: 'https://www.youtube-nocookie.com',
        playerVars: {
          autoplay: 1,
          start: Math.floor(resumePosition),
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: { target: YouTubePlayer }) => {
            activePlayer = event.target;
            const iframe = root.querySelector('iframe');
            iframe?.setAttribute('title', `Pemutar video: ${videoTitle}`);
            if (resumePosition > 0) {
              activePlayer.seekTo(resumePosition, true);
            }
            activePlayer.playVideo();
          },
          onStateChange: (event: { data: number }) => {
            if (event.data === PLAYING) {
              startTracking();
              hideResumeNote();
            } else if (event.data === PAUSED) {
              stopTracking();
              saveNow();
            } else if (event.data === ENDED) {
              stopTracking();
              saveNow(true);
            }
          },
          onError: () => {
            stopTracking();
            showFallback();
          },
        },
      });

      root.setAttribute('aria-label', `Pemutar video: ${videoTitle}`);
    } catch {
      showFallback();
    }
  };

  const facade = root.querySelector<HTMLButtonElement>('[data-player-start]');
  facade?.addEventListener('click', start, { once: true });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      stopTracking();
      saveNow();
    } else if (activePlayer && activePlayer.getPlayerState() === PLAYING) {
      startTracking();
    }
  });

  window.addEventListener('pagehide', () => {
    stopTracking();
    saveNow();
  });
}

const root = document.querySelector<HTMLElement>('[data-player]');
if (root) initPlayer(root);
