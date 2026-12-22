import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { birthdayData } from '../data/birthdayData';

const WORD_CLASSES = [
  'birthday-word birthday-word--happy',
  'birthday-word birthday-word--birthday',
  'birthday-word birthday-word--to',
  'birthday-word birthday-word--you',
  'birthday-word birthday-word--paithiyakariiii',
];

function getWordMotion(index, stepDurationSec, totalWords, reducedMotion) {
  const className = WORD_CLASSES[index] || WORD_CLASSES[0];
  const isHoldWord = index === totalWords - 1; // Hold "Paithiyakariiii" longer before fading out

  if (reducedMotion) {
    return {
      className,
      initial: { opacity: 0, scale: 0.96 },
      animate: { opacity: [0, 0.94, 0.94, 0], scale: 1 },
      transition: {
        duration: isHoldWord ? 2.4 : stepDurationSec,
        times: isHoldWord ? [0, 0.22, 0.78, 1] : [0, 0.35, 0.65, 1],
        ease: 'easeInOut',
      },
    };
  }

  if (isHoldWord) {
    return {
      className,
      initial: { opacity: 0, scale: 0.76 },
      animate: {
        opacity: [0, 0.96, 0.96, 0],
        scale: [0.76, 1, 1.04, 1.09],
      },
      transition: {
        duration: 2.8,
        times: [0, 0.2, 0.78, 1],
        ease: 'easeInOut',
      },
    };
  }

  return {
    className,
    initial: { opacity: 0, scale: 0.76 },
    animate: {
      opacity: [0, 0.96, 0.96, 0],
      scale: [0.76, 1, 1.03, 1.1],
    },
    transition: {
      duration: stepDurationSec,
      times: [0, 0.35, 0.65, 1],
      ease: 'easeInOut',
    },
  };
}

export default function BirthdayReveal({ onStartExit, onComplete }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { recipientName, birthdayReveal, countdown } = birthdayData;
  const { sequenceWords, headline, quote, buttonLabel } = birthdayReveal;
  const stepDurationSec = countdown.stepDurationMs / 1000;

  const [wordIndex, setWordIndex] = useState(0);
  const [phase, setPhase] = useState('sequence'); // 'sequence' -> 'final' -> 'exiting'
  const lastCompletedWordRef = useRef(-1);
  const hasNavigatedRef = useRef(false);
  const exitTimerRef = useRef(0);

  useEffect(() => {
    return () => {
      window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  const handleWordComplete = () => {
    if (phase !== 'sequence') return;
    if (lastCompletedWordRef.current >= wordIndex) return;
    lastCompletedWordRef.current = wordIndex;

    if (wordIndex < sequenceWords.length - 1) {
      setWordIndex((prev) => prev + 1);
    } else {
      setPhase('final');
    }
  };

  const handleOpenSurprise = () => {
    if (hasNavigatedRef.current || phase !== 'final') return;
    hasNavigatedRef.current = true;
    setPhase('exiting');
    onStartExit?.();

    const exitDelay = prefersReducedMotion ? 320 : 520;
    exitTimerRef.current = window.setTimeout(() => {
      onComplete?.();
    }, exitDelay);
  };

  const activeWord = phase === 'sequence' ? sequenceWords[wordIndex] : null;
  const wordMotion = getWordMotion(
    wordIndex,
    stepDurationSec,
    sequenceWords.length,
    prefersReducedMotion
  );

  const topDropOffset = prefersReducedMotion ? 0 : -28;
  const lineEnterDuration = prefersReducedMotion ? 0.45 : 0.9;

  return (
    <section className="birthday-stage" aria-label="Birthday celebration reveal">
      <div className="birthday-content-layer">
        <AnimatePresence mode="wait">
          {activeWord !== null && (
            <motion.h1
              key={activeWord}
              className={wordMotion.className}
              initial={wordMotion.initial}
              animate={wordMotion.animate}
              transition={wordMotion.transition}
              onAnimationComplete={handleWordComplete}
              aria-live="polite"
            >
              {activeWord}
            </motion.h1>
          )}

          {(phase === 'final' || phase === 'exiting') && (
            <motion.div
              key="final-greeting"
              className="birthday-final-card"
              initial={{ opacity: 1 }}
              animate={
                phase === 'exiting'
                  ? { opacity: 0, scale: prefersReducedMotion ? 1 : 0.96 }
                  : { opacity: 1, scale: 1 }
              }
              transition={{
                duration: phase === 'exiting' ? (prefersReducedMotion ? 0.25 : 0.45) : 0.2,
                ease: 'easeInOut',
              }}
            >
              <motion.p
                className="birthday-final-headline"
                initial={{ opacity: 0, y: topDropOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: lineEnterDuration,
                  delay: 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {headline}
              </motion.p>

              <motion.h1
                className="birthday-final-name"
                initial={{ opacity: 0, y: topDropOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: lineEnterDuration,
                  delay: 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {recipientName}
              </motion.h1>

              <motion.p
                className="birthday-final-quote"
                initial={{ opacity: 0, y: topDropOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: lineEnterDuration,
                  delay: 0.85,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                &ldquo;{quote}&rdquo;
              </motion.p>

              <motion.button
                type="button"
                className="surprise-cta-button"
                onClick={handleOpenSurprise}
                disabled={phase === 'exiting'}
                initial={{ opacity: 0, y: topDropOffset }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                transition={{
                  duration: lineEnterDuration,
                  delay: 1.25,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {buttonLabel}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
