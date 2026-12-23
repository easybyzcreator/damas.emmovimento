import { useCallback, useEffect, useRef, useState } from 'react';
import { CommunitySettings } from '../types';
import { sanitizeExternalUrl } from './brDate';

export const DEFAULT_AMBIENT_MUSIC_DRIVE_ID = '1tEdwm5eeK894l73O62lrc_A51ZTRyQW4';

const RAW_DRIVE_ID_REGEX = /^[A-Za-z0-9_-]{15,80}$/;

/**
 * Extracts a Google Drive file ID from a raw ID or any standard Drive share/download URL.
 */
export function extractGoogleDriveFileId(input?: string): string {
  const raw = (input || '').trim();
  if (!raw) return '';

  if (RAW_DRIVE_ID_REGEX.test(raw) && !raw.includes('http') && !raw.includes('/')) {
    return raw;
  }

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'drive.google.com' ||
      host === 'drive.usercontent.google.com' ||
      host === 'docs.google.com'
    ) {
      const pathMatch = /\/file\/d\/([A-Za-z0-9_-]{10,80})/.exec(parsed.pathname);
      if (pathMatch?.[1]) return pathMatch[1];

      const idParam = (parsed.searchParams.get('id') || '').trim();
      if (RAW_DRIVE_ID_REGEX.test(idParam)) return idParam;
    }
  } catch {
    // Not a URL — fall through
  }

  return '';
}

/**
 * Preserves either a Google Drive file ID or a safe external https:// URL when saving in Admin.
 */
export function normalizeAdminMusicInput(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) return driveId;
  return sanitizeExternalUrl(trimmed);
}

/**
 * Resolves the playable audio URL for /site and /links.
 * Enabled by default using the community's Google Drive track unless explicitly disabled in Admin.
 */
export function resolveAmbientAudioUrl(settings: CommunitySettings): string {
  if (settings.siteMusicEnabled === false) {
    return '';
  }

  const raw = (settings.siteMusicUrl || '').trim();
  if (!raw) {
    return `/api/audio/drive/${DEFAULT_AMBIENT_MUSIC_DRIVE_ID}`;
  }

  const driveId = extractGoogleDriveFileId(raw);
  if (driveId) {
    return `/api/audio/drive/${driveId}`;
  }

  const external = sanitizeExternalUrl(raw);
  if (external) {
    return external;
  }

  return `/api/audio/drive/${DEFAULT_AMBIENT_MUSIC_DRIVE_ID}`;
}

/**
 * Shared ambient background audio controller for /site and /links.
 * Attempts soft playback immediately and unlocks seamlessly on the first user gesture
 * when browser autoplay policy requires interaction.
 */
export function useAmbientMusic(musicUrl: string, volume = 0.18) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedByUserRef = useRef(false);
  const [musicPlaying, setMusicPlaying] = useState(false);

  useEffect(() => {
    if (!musicUrl) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setMusicPlaying(false);
      return;
    }

    const audio = new Audio(musicUrl);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = volume;
    audioRef.current = audio;

    const handlePlay = () => setMusicPlaying(true);
    const handlePause = () => setMusicPlaying(false);

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    let unlocked = false;
    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', tryStartOnInteraction);
      window.removeEventListener('touchstart', tryStartOnInteraction);
      window.removeEventListener('keydown', tryStartOnInteraction);
    };

    const tryStartOnInteraction = () => {
      if (unlocked || mutedByUserRef.current || !audioRef.current) return;
      audioRef.current
        .play()
        .then(() => {
          unlocked = true;
          setMusicPlaying(true);
          removeUnlockListeners();
        })
        .catch(() => {
          // Will retry on next gesture or explicit click on toggle button
        });
    };

    // Attempt immediate autoplay if browser permits
    if (!mutedByUserRef.current) {
      audio
        .play()
        .then(() => {
          unlocked = true;
          setMusicPlaying(true);
        })
        .catch(() => {
          // Browser held autoplay until first user gesture
          window.addEventListener('pointerdown', tryStartOnInteraction, { passive: true });
          window.addEventListener('touchstart', tryStartOnInteraction, { passive: true });
          window.addEventListener('keydown', tryStartOnInteraction, { passive: true });
        });
    }

    return () => {
      removeUnlockListeners();
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [musicUrl, volume]);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      mutedByUserRef.current = true;
      audio.pause();
      setMusicPlaying(false);
    } else {
      mutedByUserRef.current = false;
      audio.volume = volume;
      audio
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => setMusicPlaying(false));
    }
  }, [volume]);

  return { musicPlaying, toggleMusic };
}
