import { useCallback, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import MatrixRain from './MatrixRain';
import Countdown from './Countdown';
import BirthdayReveal from './BirthdayReveal';
import ASCIIReveal from './ASCIIReveal';
import SpecialMessage from './SpecialMessage';
import DescribeIntro from './DescribeIntro';
import MemoryGallery from './MemoryGallery';
import FinalSurprise from './FinalSurprise';
import { birthdayData, EXPERIENCE_STAGES } from '../data/birthdayData';

export default function TransitionManager() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [sessionKey, setSessionKey] = useState(0);
  const [stage, setStage] = useState(EXPERIENCE_STAGES.COUNTDOWN);
  const [rainPhase, setRainPhase] = useState('rain'); // 'rain' | 'romantic' | 'exiting'
  const [rainReachedBottom, setRainReachedBottom] = useState(false);

  const handleRainReachedBottom = useCallback(() => {
    setRainReachedBottom(true);
  }, []);

  const handleCountdownDigitsComplete = useCallback(() => {
    setRainPhase('romantic');
    setStage(EXPERIENCE_STAGES.BIRTHDAY_REVEAL);
  }, []);

  const handleBirthdayStartExit = useCallback(() => {
    setRainPhase('exiting');
  }, []);

  const handleBirthdayComplete = useCallback(() => {
    setStage(EXPERIENCE_STAGES.ASCII_REVEAL);
  }, []);

  const handleAsciiComplete = useCallback(() => {
    setStage(EXPERIENCE_STAGES.SPECIAL_MESSAGE);
  }, []);

  const handleSpecialMessageComplete = useCallback(() => {
    setStage(EXPERIENCE_STAGES.DESCRIBE_INTRO);
  }, []);

  const handleDescribeIntroComplete = useCallback(() => {
    setStage(EXPERIENCE_STAGES.MEMORY_GALLERY);
  }, []);

  const handleGalleryComplete = useCallback(() => {
    setStage(EXPERIENCE_STAGES.FINAL_SURPRISE);
  }, []);

  const handleReplay = useCallback(() => {
    setRainReachedBottom(false);
    setRainPhase('rain');
    setStage(EXPERIENCE_STAGES.COUNTDOWN);
    setSessionKey((prev) => prev + 1);
  }, []);

  const showContinuousRain =
    stage === EXPERIENCE_STAGES.COUNTDOWN || stage === EXPERIENCE_STAGES.BIRTHDAY_REVEAL;

  return (
    <main key={sessionKey} className="experience-shell">
      <AnimatePresence>
        {showContinuousRain && (
          <motion.div
            key="persistent-rain"
            className="persistent-rain-layer"
            initial={{ opacity: 1 }}
            animate={{ opacity: rainPhase === 'exiting' ? 0.35 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.4 : 0.85, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            <MatrixRain
              rainPhrase={birthdayData.countdown.rainPhrase}
              phase={rainPhase}
              dissolveDurationMs={birthdayData.countdown.dissolveDurationMs}
              reducedMotion={prefersReducedMotion}
              onRainReachedBottom={handleRainReachedBottom}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {stage === EXPERIENCE_STAGES.COUNTDOWN && (
          <motion.div
            key={EXPERIENCE_STAGES.COUNTDOWN}
            className="stage-layer"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0 }}
          >
            <Countdown
              ready={rainReachedBottom}
              onDigitsComplete={handleCountdownDigitsComplete}
            />
          </motion.div>
        )}

        {stage === EXPERIENCE_STAGES.BIRTHDAY_REVEAL && (
          <motion.div
            key={EXPERIENCE_STAGES.BIRTHDAY_REVEAL}
            className="stage-layer"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.2 : 0.25,
              ease: 'easeOut',
            }}
          >
            <BirthdayReveal
              onStartExit={handleBirthdayStartExit}
              onComplete={handleBirthdayComplete}
            />
          </motion.div>
        )}

        {stage === EXPERIENCE_STAGES.ASCII_REVEAL && (
          <motion.div
            key={EXPERIENCE_STAGES.ASCII_REVEAL}
            className="stage-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.3 : 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <ASCIIReveal onComplete={handleAsciiComplete} />
          </motion.div>
        )}

        {stage === EXPERIENCE_STAGES.SPECIAL_MESSAGE && (
          <motion.div
            key={EXPERIENCE_STAGES.SPECIAL_MESSAGE}
            className="stage-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.3 : 0.85,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <SpecialMessage onComplete={handleSpecialMessageComplete} />
          </motion.div>
        )}

        {stage === EXPERIENCE_STAGES.DESCRIBE_INTRO && (
          <motion.div
            key={EXPERIENCE_STAGES.DESCRIBE_INTRO}
            className="stage-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.3 : 0.7,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <DescribeIntro onComplete={handleDescribeIntroComplete} />
          </motion.div>
        )}

        {stage === EXPERIENCE_STAGES.MEMORY_GALLERY && (
          <motion.div
            key={EXPERIENCE_STAGES.MEMORY_GALLERY}
            className="stage-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.35 : 0.85,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <MemoryGallery onComplete={handleGalleryComplete} />
          </motion.div>
        )}

        {stage === EXPERIENCE_STAGES.FINAL_SURPRISE && (
          <motion.div
            key={EXPERIENCE_STAGES.FINAL_SURPRISE}
            className="stage-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.35 : 0.9,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <FinalSurprise onReplay={handleReplay} />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
