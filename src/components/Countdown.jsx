import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { birthdayData } from '../data/birthdayData';

export default function Countdown({ ready = false, onDigitsComplete }) {
  const prefersReducedMotion = useReducedMotion();
  const { sequence, stepDurationMs } = birthdayData.countdown;

  const [stepIndex, setStepIndex] = useState(0);
  const lastCompletedStepRef = useRef(-1);

  const activeNumber = ready && stepIndex < sequence.length ? sequence[stepIndex] : null;
  const stepDurationSec = stepDurationMs / 1000;

  const handleDigitComplete = () => {
    if (!ready || stepIndex >= sequence.length) return;
    if (lastCompletedStepRef.current >= stepIndex) return;
    lastCompletedStepRef.current = stepIndex;

    if (stepIndex < sequence.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      setStepIndex(sequence.length);
      onDigitsComplete?.();
    }
  };

  return (
    <section
      className="matrix-stage"
      aria-label="Birthday countdown opening"
    >
      <div className="matrix-vignette" aria-hidden="true" />

      <div className="countdown-overlay" aria-live="polite" aria-atomic="true">
        <AnimatePresence mode="wait">
          {activeNumber !== null && (
            <motion.span
              key={activeNumber}
              className="countdown-number"
              initial={
                prefersReducedMotion
                  ? { opacity: 0, scale: 0.96 }
                  : { opacity: 0, scale: 0.76 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: [0, 0.94, 0.94, 0], scale: 1 }
                  : {
                      opacity: [0, 0.96, 0.96, 0],
                      scale: [0.76, 1, 1.03, 1.1],
                    }
              }
              transition={{
                duration: stepDurationSec,
                times: [0, 0.35, 0.65, 1],
                ease: 'easeInOut',
              }}
              onAnimationComplete={handleDigitComplete}
            >
              {activeNumber}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
