import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Heart, Pause, Play, SkipBack, SkipForward } from 'lucide-react';

// Symmetrical 31-bar waveform: outer equalizer pulses + center 15-bar pink heart silhouette
const HEART_WAVE_BARS = [
  { top: 33, bottom: 37, side: true },
  { top: 33, bottom: 37, side: true },
  { top: 29, bottom: 41, side: true },
  { top: 33, bottom: 37, side: true },
  { top: 21, bottom: 49, side: true },
  { top: 30, bottom: 40, side: true },
  { top: 28, bottom: 42, side: true },
  { top: 32, bottom: 38, side: true },
  // Left half of heart
  { top: 28, bottom: 41, side: false },
  { top: 19, bottom: 50, side: false },
  { top: 12, bottom: 59, side: false },
  { top: 9, bottom: 67, side: false },
  { top: 9, bottom: 74, side: false },
  { top: 12, bottom: 81, side: false },
  { top: 18, bottom: 87, side: false },
  // Center cleft + tip
  { top: 25, bottom: 92, side: false },
  // Right half of heart
  { top: 18, bottom: 87, side: false },
  { top: 12, bottom: 81, side: false },
  { top: 9, bottom: 74, side: false },
  { top: 9, bottom: 67, side: false },
  { top: 12, bottom: 59, side: false },
  { top: 19, bottom: 50, side: false },
  { top: 28, bottom: 41, side: false },
  // Right outer equalizer pulses
  { top: 32, bottom: 38, side: true },
  { top: 28, bottom: 42, side: true },
  { top: 30, bottom: 40, side: true },
  { top: 21, bottom: 49, side: true },
  { top: 33, bottom: 37, side: true },
  { top: 29, bottom: 41, side: true },
  { top: 33, bottom: 37, side: true },
  { top: 33, bottom: 37, side: true },
];

function HeartWaveform({ isPlaying, reducedMotion }) {
  return (
    <div
      className={`heart-waveform ${isPlaying && !reducedMotion ? 'heart-waveform--playing' : ''}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 310 100" className="heart-waveform-svg" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="heartWaveGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff7ac3" />
            <stop offset="55%" stopColor="#ff2a95" />
            <stop offset="100%" stopColor="#e6007a" />
          </linearGradient>
        </defs>
        {HEART_WAVE_BARS.map((bar, idx) => {
          const height = Math.max(4, bar.bottom - bar.top);
          const x = 6 + idx * 9.8;
          const midY = (bar.top + bar.bottom) / 2;
          return (
            <rect
              key={idx}
              x={x}
              y={bar.top}
              width="4.2"
              height={height}
              rx="2.1"
              fill="url(#heartWaveGrad)"
              className={bar.side ? 'heart-wave-bar heart-wave-bar--side' : 'heart-wave-bar'}
              style={{
                transformOrigin: `${x + 2.1}px ${midY}px`,
                animationDelay: `${(idx % 7) * 0.11}s`,
              }}
            />
          );
        })}
      </svg>
    </div>
  );
}

export default function MusicPlayer({
  memory,
  onPrev,
  onNext,
  hasPrev = true,
  hasNext = true,
  isLiked = false,
  onToggleLike,
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const audioRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0..100
  const [duration, setDuration] = useState(30);
  const [showSpotify, setShowSpotify] = useState(false);

  const hasAudioFile = Boolean(memory?.audioSrc);
  const hasSpotify = Boolean(memory?.spotifyEmbedUrl);

  // Simulated progress timer when no audio file is attached yet
  useEffect(() => {
    if (!isPlaying || hasAudioFile || hasSpotify) return undefined;

    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 100 / (30 * 10);
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [isPlaying, hasAudioFile, hasSpotify]);

  const handleTogglePlay = () => {
    if (hasSpotify && !hasAudioFile) {
      setShowSpotify((prev) => !prev);
      setIsPlaying((prev) => !prev);
      return;
    }

    if (hasAudioFile && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch(() => {
          setIsPlaying(false);
        });
      }
      return;
    }

    setIsPlaying((prev) => !prev);
  };

  const handleSeek = (e) => {
    const nextPct = Number(e.target.value);
    setProgress(nextPct);
    if (hasAudioFile && audioRef.current && duration > 0) {
      audioRef.current.currentTime = (nextPct / 100) * duration;
    }
  };

  return (
    <div className="music-player">
      {hasAudioFile && (
        <audio
          ref={audioRef}
          src={memory.audioSrc}
          preload="metadata"
          onLoadedMetadata={(e) => {
            if (e.currentTarget.duration && Number.isFinite(e.currentTarget.duration)) {
              setDuration(e.currentTarget.duration);
            }
          }}
          onTimeUpdate={(e) => {
            const cur = e.currentTarget.currentTime;
            const dur = e.currentTarget.duration || duration || 1;
            setProgress((cur / dur) * 100);
          }}
          onEnded={(e) => {
            e.currentTarget.currentTime = 0;
            setIsPlaying(false);
            setProgress(0);
          }}
        />
      )}

      {/* Row 1: Song title & description on left + Heart icon on right */}
      <div className="player-meta-row">
        <div className="player-song-meta">
          <p className="player-song-title">{memory?.songTitle || 'Your Song'}</p>
          {memory?.description && <p className="player-song-desc">{memory.description}</p>}
        </div>

        <motion.button
          type="button"
          className={`player-heart-btn ${isLiked ? 'player-heart-btn--active' : ''}`}
          onClick={onToggleLike}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.82 }}
          whileHover={prefersReducedMotion ? undefined : { scale: 1.12 }}
          aria-label={isLiked ? 'Unlike memory' : 'Like memory'}
          aria-pressed={isLiked}
        >
          <Heart
            size={22}
            fill={isLiked ? '#ff3b9a' : 'rgba(255, 59, 154, 0.88)'}
            stroke={isLiked ? '#ffd6eb' : '#ff5aa8'}
            strokeWidth={1.75}
          />
        </motion.button>
      </div>

      {/* Row 2: Scrubber Progress Bar */}
      <div className="player-scrubber-wrap">
        <div className="player-scrubber-track" aria-hidden="true">
          <div className="player-scrubber-fill" style={{ width: `${progress}%` }} />
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="0.2"
          value={progress}
          onChange={handleSeek}
          className="player-scrubber-input"
          aria-label="Song progress"
        />
      </div>

      {/* Row 3: Previous / Play-Pause / Next */}
      <div className="player-controls-row">
        <motion.button
          type="button"
          className="player-nav-btn"
          onClick={onPrev}
          disabled={!hasPrev}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
          aria-label="Previous photo and song"
        >
          <SkipBack size={22} fill="currentColor" strokeWidth={1.8} />
        </motion.button>

        <motion.button
          type="button"
          className="player-play-btn"
          onClick={handleTogglePlay}
          whileHover={prefersReducedMotion ? undefined : { scale: 1.07 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
          aria-label={isPlaying ? 'Pause song' : 'Play song'}
        >
          {isPlaying ? (
            <Pause size={22} fill="currentColor" strokeWidth={1.8} />
          ) : (
            <Play size={22} fill="currentColor" strokeWidth={1.8} className="player-play-icon" />
          )}
        </motion.button>

        <motion.button
          type="button"
          className="player-nav-btn"
          onClick={onNext}
          disabled={!hasNext}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
          aria-label="Next photo and song"
        >
          <SkipForward size={22} fill="currentColor" strokeWidth={1.8} />
        </motion.button>
      </div>

      {/* Optional Spotify Embed when user supplies spotifyEmbedUrl (never autoplays) */}
      {hasSpotify && showSpotify && (
        <div className="player-spotify-embed">
          <iframe
            src={memory.spotifyEmbedUrl}
            title={memory.songTitle || 'Spotify Player'}
            width="100%"
            height="80"
            frameBorder="0"
            allow="encrypted-media"
            loading="lazy"
          />
        </div>
      )}

      {/* Row 4: Pink Heart-Shaped Audio Waveform */}
      <HeartWaveform isPlaying={isPlaying} reducedMotion={prefersReducedMotion} />
    </div>
  );
}
