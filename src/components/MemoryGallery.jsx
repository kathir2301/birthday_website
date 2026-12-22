import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Heart, ImagePlus } from 'lucide-react';
import MusicPlayer from './MusicPlayer';
import { birthdayData } from '../data/birthdayData';

function PhotoSlide({ memory }) {
  const [isLandscape, setIsLandscape] = useState(false);

  const handleLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth && naturalHeight) {
      setIsLandscape(naturalWidth > naturalHeight);
    }
  };

  if (!memory.photo) {
    return (
      <div className="photo-frame-empty">
        <div className="photo-empty-icon" aria-hidden="true">
          <ImagePlus size={28} strokeWidth={1.4} />
        </div>
        <p className="photo-empty-chapter">{memory.title}</p>
        <p className="photo-empty-ratio">3 : 4 Photo Frame</p>
      </div>
    );
  }

  return (
    <div className="photo-frame-media">
      {isLandscape && (
        <img
          src={memory.photo}
          alt=""
          aria-hidden="true"
          className="photo-frame-backdrop"
        />
      )}
      <img
        src={memory.photo}
        alt={memory.title || 'Memory'}
        onLoad={handleLoad}
        className={isLandscape ? 'photo-frame-img photo-frame-img--contain' : 'photo-frame-img'}
        loading="lazy"
      />
    </div>
  );
}

export default function MemoryGallery({ onComplete }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const memories = birthdayData.memories || [];
  const continueLabel = birthdayData.memoryGallery?.continueLabel || 'Final Surprise ❤️‍🩹';

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [likedIds, setLikedIds] = useState(() => new Set());

  const currentMemory = memories[currentIndex] || null;
  const total = memories.length;
  const isLastSlide = total > 0 && currentIndex === total - 1;

  const handlePrev = () => {
    if (total <= 1) return;
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    if (total <= 1) return;
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const handleToggleLike = () => {
    if (!currentMemory) return;
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(currentMemory.id)) next.delete(currentMemory.id);
      else next.add(currentMemory.id);
      return next;
    });
  };

  return (
    <section className="gallery-stage" aria-label="The Way I Describe You photo and song gallery">
      <div className="gallery-ambient-aura" aria-hidden="true" />

      <motion.div
        className="gallery-frame-card"
        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0.35 : 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* 3:4 Photo Frame matching reference silhouette */}
        <div className="photo-frame-3x4">
          <AnimatePresence mode="wait" custom={direction}>
            {currentMemory && (
              <motion.div
                key={currentMemory.id}
                custom={direction}
                className="photo-frame-inner"
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: direction * 28, scale: 0.98 }
                }
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: direction * -28, scale: 0.98 }
                }
                transition={{ duration: prefersReducedMotion ? 0.25 : 0.42, ease: [0.22, 1, 0.36, 1] }}
              >
                <PhotoSlide memory={currentMemory} />
              </motion.div>
            )}
          </AnimatePresence>

          {total > 1 && (
            <div className="photo-slide-dots" aria-label="Memory slide progress">
              {memories.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className={`photo-dot ${idx === currentIndex ? 'photo-dot--active' : ''}`}
                  onClick={() => {
                    setDirection(idx >= currentIndex ? 1 : -1);
                    setCurrentIndex(idx);
                  }}
                  aria-label={`View memory ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right column in landscape (stacks seamlessly below in portrait) */}
        <div className="gallery-player-col">
          <MusicPlayer
            key={currentMemory?.id || 'empty-memory'}
            memory={currentMemory}
            onPrev={handlePrev}
            onNext={handleNext}
            hasPrev={total > 1}
            hasNext={total > 1}
            isLiked={currentMemory ? likedIds.has(currentMemory.id) : false}
            onToggleLike={handleToggleLike}
          />

          {/* Subtle entry to Final Surprise once ready */}
          {isLastSlide && onComplete && (
            <motion.button
              type="button"
              className="gallery-continue-btn"
              onClick={onComplete}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            >
              <Heart size={14} fill="currentColor" aria-hidden="true" />
              <span>{continueLabel}</span>
            </motion.button>
          )}
        </div>
      </motion.div>
    </section>
  );
}
