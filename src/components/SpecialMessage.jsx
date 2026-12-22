import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { birthdayData } from '../data/birthdayData';

function createSoftEmberSprites() {
  const palettes = [
    { core: 'rgba(255, 244, 250, 0.94)', mid: 'rgba(255, 133, 193, 0.54)', outer: 'rgba(255, 30, 138, 0)' },
    { core: 'rgba(248, 218, 255, 0.9)', mid: 'rgba(201, 167, 235, 0.46)', outer: 'rgba(130, 18, 138, 0)' },
    { core: 'rgba(255, 214, 235, 0.92)', mid: 'rgba(255, 77, 166, 0.5)', outer: 'rgba(230, 0, 122, 0)' },
  ];

  return palettes.map((stops) => {
    const size = 40;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const center = size / 2;
    const grad = ctx.createRadialGradient(center, center, 0.5, center, center, center);
    grad.addColorStop(0, stops.core);
    grad.addColorStop(0.32, stops.mid);
    grad.addColorStop(1, stops.outer);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return c;
  });
}

function rectsOverlap(a, b, margin = 16) {
  return !(
    a.right + margin < b.left ||
    a.left - margin > b.right ||
    a.bottom + margin < b.top ||
    a.top - margin > b.bottom
  );
}

function AmbientEmbersCanvas({ reducedMotion, celebrated, yesHovered }) {
  const canvasRef = useRef(null);
  const reducedRef = useRef(reducedMotion);
  const celebratedRef = useRef(celebrated);
  const yesHoveredRef = useRef(yesHovered);
  const burstSpawnedRef = useRef(false);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    celebratedRef.current = celebrated;
  }, [celebrated]);

  useEffect(() => {
    yesHoveredRef.current = yesHovered;
  }, [yesHovered]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const sprites = createSoftEmberSprites();
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const embers = [];
    const bursts = [];
    const sparkles = [];
    const pointer = { x: width / 2, y: height / 2, active: false };
    let rafId = 0;
    let resizeTimer = 0;
    let lastTime = performance.now();

    const seed = () => {
      embers.length = 0;
      sparkles.length = 0;
      const isMobile = width < 640;
      const count = isMobile ? 32 : 58;
      const sparkleCount = isMobile ? 20 : 38;

      for (let i = 0; i < count; i += 1) {
        embers.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 9,
          vy: -(6 + Math.random() * 15),
          radius: 5 + Math.random() * 12,
          alpha: 0.2 + Math.random() * 0.36,
          spriteIdx: (Math.random() * sprites.length) | 0,
          swayFreq: 0.6 + Math.random() * 1.1,
          swayPhase: Math.random() * Math.PI * 2,
          pulseFreq: 0.8 + Math.random() * 1.4,
          pulsePhase: Math.random() * Math.PI * 2,
        });
      }

      for (let i = 0; i < sparkleCount; i += 1) {
        sparkles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vy: -(2 + Math.random() * 6),
          size: 1.2 + Math.random() * 1.8,
          freq: 1.2 + Math.random() * 2.0,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const spawnBurst = () => {
      const cx = width * 0.5;
      const cy = height * 0.46;
      const count = width < 640 ? 36 : 56;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
        const speed = 55 + Math.random() * 170;
        bursts.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 22,
          radius: 6 + Math.random() * 12,
          life: 0,
          maxLife: 1.1 + Math.random() * 0.7,
          spriteIdx: (Math.random() * sprites.length) | 0,
        });
      }
    };

    const configure = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    configure();

    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(configure, 120);
    };
    const handlePointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const handlePointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    const draw = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now / 1000;
      const isReduced = reducedRef.current;
      const isCelebrated = celebratedRef.current;
      const hoverBoost = yesHoveredRef.current ? 1.25 : 1;
      const boost = isCelebrated ? 1.6 : hoverBoost;

      if (isCelebrated && !burstSpawnedRef.current && !isReduced) {
        burstSpawnedRef.current = true;
        spawnBurst();
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < embers.length; i += 1) {
        const e = embers[i];
        if (!isReduced) {
          let driftX = e.vx + Math.sin(t * e.swayFreq + e.swayPhase) * 8;
          let driftY = e.vy * boost;

          if (pointer.active) {
            const dx = e.x - pointer.x;
            const dy = e.y - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > 1 && d2 < 25600) {
              const d = Math.sqrt(d2);
              const push = (1 - d / 160) * 32;
              driftX += (dx / d) * push;
              driftY += (dy / d) * push;
            }
          }

          e.x += driftX * dt;
          e.y += driftY * dt;

          if (e.y < -e.radius * 2) {
            e.y = height + e.radius * 2;
            e.x = Math.random() * width;
          }
          if (e.x < -e.radius * 2) e.x = width + e.radius * 2;
          if (e.x > width + e.radius * 2) e.x = -e.radius * 2;
        }

        const pulse = isReduced ? 0.8 : 0.65 + 0.35 * Math.sin(t * e.pulseFreq + e.pulsePhase);
        ctx.globalAlpha = Math.min(1, e.alpha * pulse * boost);
        ctx.drawImage(
          sprites[e.spriteIdx],
          e.x - e.radius,
          e.y - e.radius,
          e.radius * 2,
          e.radius * 2
        );
      }

      ctx.fillStyle = '#fff2f8';
      for (let i = 0; i < sparkles.length; i += 1) {
        const sp = sparkles[i];
        if (!isReduced) {
          sp.y += sp.vy * dt * boost;
          if (sp.y < -10) {
            sp.y = height + 10;
            sp.x = Math.random() * width;
          }
        }
        const twinkle = isReduced
          ? 0.4
          : Math.max(0.06, 0.5 + 0.5 * Math.sin(t * sp.freq + sp.phase));
        ctx.globalAlpha = Math.min(1, twinkle * 0.68 * hoverBoost);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        const b = bursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        const p = b.life / b.maxLife;
        b.vx *= 0.96;
        b.vy = b.vy * 0.96 + 18 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        ctx.globalAlpha = Math.max(0, (1 - p) * 0.85);
        ctx.drawImage(
          sprites[b.spriteIdx],
          b.x - b.radius,
          b.y - b.radius,
          b.radius * 2,
          b.radius * 2
        );
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="message-canvas" aria-hidden="true" />;
}

export default function SpecialMessage({ onComplete }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const {
    questionPrefix,
    highlightWord,
    questionSuffix,
    yesLabel,
    noLabel,
    yesReply,
    noReplies,
  } = birthdayData.specialMessage;

  const [noAttempts, setNoAttempts] = useState(0);
  const [noPos, setNoPos] = useState(null); // null while resting beside Yes; { startX, startY, x, y } once dodging
  const [yesHovered, setYesHovered] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const questionRef = useRef(null);
  const yesBtnRef = useRef(null);
  const noBtnRef = useRef(null);
  const hasConfirmedRef = useRef(false);
  const transitionTimerRef = useRef(0);

  useEffect(() => {
    const handleResize = () => {
      setNoPos((prev) => {
        if (!prev || !noBtnRef.current) return null;
        const rect = noBtnRef.current.getBoundingClientRect();
        const pad = 24;
        return {
          ...prev,
          x: Math.min(prev.x, Math.max(pad, window.innerWidth - rect.width - pad)),
          y: Math.min(prev.y, Math.max(pad, window.innerHeight - rect.height - pad)),
        };
      });
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      window.clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const handleDodgeNo = () => {
    if (accepted) return;
    setNoAttempts((prev) => prev + 1);

    if (prefersReducedMotion || !noBtnRef.current) return;

    const btnRect = noBtnRef.current.getBoundingClientRect();
    const isShortScreen = window.innerHeight < 500;
    const pad = isShortScreen ? 12 : 24;
    const minLeft = pad;
    const maxLeft = Math.max(pad, window.innerWidth - btnRect.width - pad);
    const minTop = pad;
    const maxTop = Math.max(pad, window.innerHeight - btnRect.height - pad);

    const questionRect = questionRef.current?.getBoundingClientRect();
    const yesRect = yesBtnRef.current?.getBoundingClientRect();
    const minLeap = window.innerWidth < 640 || isShortScreen ? 64 : 140;

    let bestLeft = minLeft + Math.random() * (maxLeft - minLeft);
    let bestTop = minTop + Math.random() * (maxTop - minTop);

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const candLeft = minLeft + Math.random() * (maxLeft - minLeft);
      const candTop = minTop + Math.random() * (maxTop - minTop);
      const candRect = {
        left: candLeft,
        top: candTop,
        right: candLeft + btnRect.width,
        bottom: candTop + btnRect.height,
      };

      const hitsQuestion = questionRect && rectsOverlap(candRect, questionRect, 20);
      const hitsYes = yesRect && rectsOverlap(candRect, yesRect, 24);
      const farEnough = Math.hypot(candLeft - btnRect.left, candTop - btnRect.top) >= minLeap;

      bestLeft = candLeft;
      bestTop = candTop;
      if (!hitsQuestion && !hitsYes && farEnough) break;
    }

    setNoPos((prev) => ({
      startX: prev ? prev.x : btnRect.left,
      startY: prev ? prev.y : btnRect.top,
      x: Math.round(bestLeft),
      y: Math.round(bestTop),
    }));
  };

  const handleYesClick = () => {
    if (hasConfirmedRef.current || accepted) return;
    hasConfirmedRef.current = true;
    setAccepted(true);

    const delay = prefersReducedMotion ? 850 : 1650;
    transitionTimerRef.current = window.setTimeout(() => {
      onComplete?.();
    }, delay);
  };

  const whisperText =
    noAttempts > 0 && noReplies?.length
      ? noReplies[(noAttempts - 1) % noReplies.length]
      : '';

  const noScale = prefersReducedMotion ? 1 : Math.max(0.84, 1 - noAttempts * 0.03);
  const yesExpandWidth = Math.min(380, 118 + noAttempts * 42);

  return (
    <section className="message-stage" aria-label="Special birthday question">
      <AmbientEmbersCanvas
        reducedMotion={prefersReducedMotion}
        celebrated={accepted}
        yesHovered={yesHovered}
      />

      <div className={`message-ambient-aura ${yesHovered ? 'message-ambient-aura--warm' : ''}`} aria-hidden="true" />

      <div className="message-card">
        <motion.div
          ref={questionRef}
          className="message-lockup"
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.4 : 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="message-heart-orbit" aria-hidden="true">
            {!prefersReducedMotion && (
              <>
                <span className="message-halo-ring message-halo-ring--one" />
                <span className="message-halo-ring message-halo-ring--two" />
              </>
            )}

            <svg
              className="message-heart-svg"
              viewBox="0 0 140 106"
              fill="none"
            >
              <defs>
                <linearGradient id="messageHeartFill" x1="70" y1="18" x2="70" y2="78" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ff6ab4" />
                  <stop offset="55%" stopColor="#ff1e8a" />
                  <stop offset="100%" stopColor="#c40058" />
                </linearGradient>
                <linearGradient id="messageRibbonStroke" x1="28" y1="14" x2="112" y2="96" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fff4fa" />
                  <stop offset="50%" stopColor="#ffcce6" />
                  <stop offset="100%" stopColor="#ff85c1" />
                </linearGradient>
              </defs>

              <motion.path
                d="M 70 76 C 50 62, 36 46, 37 32 C 38 18, 56 16, 70 30 C 84 16, 102 18, 103 32 C 104 46, 90 62, 70 76 Z"
                fill="url(#messageHeartFill)"
                initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.7 }}
                animate={
                  prefersReducedMotion
                    ? { opacity: 0.96, scale: 1 }
                    : {
                        opacity: 0.96,
                        scale: [1, 1.06, 1, 1.03, 1],
                      }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.35 }
                    : {
                        opacity: { duration: 0.7, delay: 0.25 },
                        scale: {
                          duration: 2.8,
                          repeat: Infinity,
                          repeatDelay: 0.6,
                          ease: 'easeInOut',
                        },
                      }
                }
                style={{ transformOrigin: '70px 46px' }}
              />

              <motion.path
                d="M 40 96 C 65 78, 108 56, 110 32 C 112 10, 80 6, 70 28 C 60 6, 28 10, 30 32 C 32 56, 75 78, 100 94"
                stroke="url(#messageRibbonStroke)"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: prefersReducedMotion ? 1 : 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.94 }}
                transition={{ duration: prefersReducedMotion ? 0.3 : 1.15, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </div>

          <h1 className="message-question">
            <span className="message-question-top">
              <span className="message-question-line">{questionPrefix.trim()}</span>
              <span className="message-top-flourish" aria-hidden="true" />
            </span>
            <span className="message-forever-line">
              <span className="message-forever">{highlightWord}</span>
              <span className="message-question-mark">{questionSuffix}</span>
            </span>
          </h1>
        </motion.div>

        <AnimatePresence mode="wait">
          {!accepted ? (
            <motion.div
              key="question-controls"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{
                opacity: 0,
                scale: prefersReducedMotion ? 1 : 0.95,
                transition: { duration: prefersReducedMotion ? 0.2 : 0.3, delay: 0 },
              }}
              transition={{
                duration: prefersReducedMotion ? 0.3 : 0.65,
                delay: 0.32,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div className="message-actions">
                <motion.button
                  ref={yesBtnRef}
                  type="button"
                  className="message-btn message-btn--yes"
                  onClick={handleYesClick}
                  onMouseEnter={() => setYesHovered(true)}
                  onMouseLeave={() => setYesHovered(false)}
                  animate={{ width: yesExpandWidth }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                >
                  <span className="message-btn-label">{yesLabel}</span>
                </motion.button>

                <motion.button
                  key={noPos ? 'no-floating' : 'no-inline'}
                  ref={noBtnRef}
                  type="button"
                  className={`message-btn message-btn--no ${noPos ? 'message-btn--no-floating' : ''}`}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') handleDodgeNo();
                  }}
                  onClick={handleDodgeNo}
                  initial={noPos ? { x: noPos.startX, y: noPos.startY, scale: 1 } : false}
                  animate={
                    noPos
                      ? { x: noPos.x, y: noPos.y, scale: noScale }
                      : { x: 0, y: 0, scale: noScale }
                  }
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                >
                  {noLabel}
                </motion.button>
              </div>

              <p className="message-whisper" aria-live="polite">
                {whisperText}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="yes-confirmation"
              className="message-yes-wrap"
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: prefersReducedMotion ? 0.35 : 0.7, ease: [0.22, 1, 0.36, 1] }}
              aria-live="polite"
            >
              <p className="message-yes-reply">{yesReply}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
