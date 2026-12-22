import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Flame, RotateCcw, Sparkles, Utensils } from 'lucide-react';
import { birthdayData } from '../data/birthdayData';

const CONFETTI_COLORS = [
  '#ff4da6',
  '#ff85c1',
  '#ffd6eb',
  '#fff2f8',
  '#c9a7eb',
  '#ff1e8a',
];

function createOrbSprites() {
  const palettes = [
    { core: 'rgba(255, 244, 250, 0.94)', mid: 'rgba(255, 133, 193, 0.5)', outer: 'rgba(255, 30, 138, 0)' },
    { core: 'rgba(244, 218, 255, 0.9)', mid: 'rgba(201, 167, 235, 0.44)', outer: 'rgba(130, 18, 138, 0)' },
  ];

  return palettes.map((stops) => {
    const size = 36;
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

function CelebrationCanvas({ reducedMotion, celebrated }) {
  const canvasRef = useRef(null);
  const reducedRef = useRef(reducedMotion);
  const celebratedRef = useRef(celebrated);
  const burstTriggeredRef = useRef(false);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    celebratedRef.current = celebrated;
  }, [celebrated]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const sprites = createOrbSprites();
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const orbs = [];
    const confetti = [];
    let rafId = 0;
    let resizeTimer = 0;
    let lastTime = performance.now();

    const seedOrbs = () => {
      orbs.length = 0;
      const count = width < 640 ? 26 : 46;
      for (let i = 0; i < count; i += 1) {
        orbs.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 8,
          vy: -(5 + Math.random() * 12),
          radius: 5 + Math.random() * 11,
          alpha: 0.18 + Math.random() * 0.32,
          spriteIdx: (Math.random() * sprites.length) | 0,
          swayFreq: 0.6 + Math.random() * 1.1,
          swayPhase: Math.random() * Math.PI * 2,
          pulseFreq: 0.8 + Math.random() * 1.3,
          pulsePhase: Math.random() * Math.PI * 2,
        });
      }
    };

    const spawnCelebrationShower = () => {
      const cx = width * 0.5;
      const cy = height * 0.42;
      const count = width < 640 ? 70 : 120;

      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.35;
        const speed = 130 + Math.random() * 310;
        confetti.push({
          x: cx + (Math.random() - 0.5) * 44,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          w: 5 + Math.random() * 5,
          h: 3 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 8,
          color: CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0],
          life: 0,
          maxLife: 3.4 + Math.random() * 1.8,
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
      seedOrbs();
    };

    configure();

    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(configure, 120);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    const draw = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now / 1000;
      const isReduced = reducedRef.current;

      if (celebratedRef.current && !burstTriggeredRef.current && !isReduced) {
        burstTriggeredRef.current = true;
        spawnCelebrationShower();
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < orbs.length; i += 1) {
        const o = orbs[i];
        if (!isReduced) {
          o.x += (o.vx + Math.sin(t * o.swayFreq + o.swayPhase) * 7) * dt;
          o.y += o.vy * dt;
          if (o.y < -o.radius * 2) {
            o.y = height + o.radius * 2;
            o.x = Math.random() * width;
          }
          if (o.x < -o.radius * 2) o.x = width + o.radius * 2;
          if (o.x > width + o.radius * 2) o.x = -o.radius * 2;
        }
        const pulse = isReduced ? 0.8 : 0.65 + 0.35 * Math.sin(t * o.pulseFreq + o.pulsePhase);
        ctx.globalAlpha = Math.min(1, o.alpha * pulse);
        ctx.drawImage(
          sprites[o.spriteIdx],
          o.x - o.radius,
          o.y - o.radius,
          o.radius * 2,
          o.radius * 2
        );
      }

      ctx.globalCompositeOperation = 'source-over';

      for (let i = confetti.length - 1; i >= 0; i -= 1) {
        const p = confetti[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y > height + 30) {
          confetti.splice(i, 1);
          continue;
        }
        p.vx *= 0.988;
        p.vy = p.vy * 0.988 + 145 * dt;
        p.x += (p.vx + Math.sin(p.life * 4 + i) * 14) * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        const fade = p.life > p.maxLife * 0.72 ? 1 - (p.life - p.maxLife * 0.72) / (p.maxLife * 0.28) : 1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, fade * 0.92);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="final-canvas" aria-hidden="true" />;
}

function CakeBody({ candlesLit, onTapCandles, reducedMotion }) {
  const candlePositions = [110, 140, 170];

  return (
    <g>
      {/* Top Tier */}
      <rect x="86" y="88" width="108" height="46" rx="12" fill="url(#cakeTopTier)" />
      {/* Top Tier Icing Drips */}
      <path
        d="M 86 98 Q 86 86 98 86 L 182 86 Q 194 86 194 98 L 194 108 Q 186 116 178 106 Q 170 98 164 111 Q 156 122 148 106 Q 140 96 132 110 Q 124 120 116 106 Q 108 98 100 109 Q 92 117 86 106 Z"
        fill="url(#icingGrad)"
      />

      {/* Bottom Tier */}
      <rect x="54" y="132" width="172" height="58" rx="14" fill="url(#cakeBottomTier)" />
      {/* Bottom Tier Icing Drips */}
      <path
        d="M 54 142 Q 54 130 68 130 L 212 130 Q 226 130 226 142 L 226 154 Q 216 164 206 152 Q 196 142 186 158 Q 176 168 166 152 Q 156 142 146 157 Q 136 167 126 152 Q 116 142 106 158 Q 96 168 86 152 Q 76 142 66 155 Q 58 162 54 152 Z"
        fill="url(#icingGrad)"
      />

      {/* Pearl Frosting Trim */}
      {[72, 92, 112, 132, 148, 168, 188, 208].map((cx) => (
        <circle key={cx} cx={cx} cy="184" r="3.4" fill="#fff0f7" opacity="0.85" />
      ))}

      {/* Candles */}
      {candlePositions.map((cx, idx) => (
        <g
          key={cx}
          onClick={onTapCandles}
          style={{ cursor: candlesLit ? 'pointer' : 'default' }}
        >
          <rect
            x={cx - 4}
            y="54"
            width="8"
            height="34"
            rx="3.5"
            fill={idx === 1 ? '#ffd6eb' : '#ff99cc'}
          />
          <line x1={cx} y1="49" x2={cx} y2="54" stroke="#ffe4f2" strokeWidth="1.8" />

          {candlesLit ? (
            <motion.g
              animate={
                reducedMotion
                  ? undefined
                  : {
                      scale: [1, 1.06, 0.98, 1.04, 1],
                      rotate: [-1.5, 2, -1.5, 1, 0],
                    }
              }
              transition={{
                duration: 2.2 + idx * 0.25,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{ transformOrigin: `${cx}px 46px` }}
            >
              <motion.circle
                cx={cx}
                cy="39"
                r="26"
                fill="url(#candleHaloGrad)"
                animate={reducedMotion ? undefined : { opacity: [0.7, 1, 0.72] }}
                transition={{ duration: 2.4 + idx * 0.2, repeat: Infinity, ease: 'easeInOut' }}
              />
              <circle cx={cx} cy="40" r="14" fill="url(#candleCoreGlow)" />
              <path
                d={`M ${cx} 28 C ${cx + 6} 36, ${cx + 6} 46, ${cx} 49 C ${cx - 6} 46, ${cx - 6} 36, ${cx} 28 Z`}
                fill="url(#flameOuter)"
              />
              <path
                d={`M ${cx} 35 C ${cx + 3} 40, ${cx + 3} 46, ${cx} 48 C ${cx - 3} 46, ${cx - 3} 40, ${cx} 35 Z`}
                fill="#fff9e6"
              />
            </motion.g>
          ) : (
            <motion.path
              d={`M ${cx} 48 Q ${cx - 4} 38 ${cx + 2} 28`}
              stroke="rgba(255, 224, 242, 0.35)"
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
              initial={{ opacity: 0.75, y: 0 }}
              animate={{ opacity: 0, y: -14 }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
            />
          )}
        </g>
      ))}
    </g>
  );
}

export default function FinalSurprise({ onReplay }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { finalSurprise } = birthdayData;
  const {
    wishPrompt,
    blowButtonLabel,
    cutPrompt,
    cutButtonLabel,
    endingTitle,
    endingEmoji,
    endingMessage,
    endingSignoff,
    replayLabel,
  } = finalSurprise;

  const [phase, setPhase] = useState('wish'); // 'wish' -> 'readyToCut' -> 'cutting' -> 'celebrated'
  const dragStartYRef = useRef(null);
  const cutTimerRef = useRef(0);

  useEffect(() => {
    return () => {
      window.clearTimeout(cutTimerRef.current);
    };
  }, []);

  const handleBlowCandles = () => {
    if (phase !== 'wish') return;
    setPhase('readyToCut');
  };

  const triggerCut = () => {
    if (phase !== 'readyToCut') return;
    setPhase('cutting');

    const cutDuration = prefersReducedMotion ? 350 : 750;
    cutTimerRef.current = window.setTimeout(() => {
      setPhase('celebrated');
    }, cutDuration);
  };

  const handlePointerDown = (e) => {
    if (phase !== 'readyToCut') return;
    dragStartYRef.current = e.clientY;
  };

  const handlePointerMove = (e) => {
    if (phase !== 'readyToCut' || dragStartYRef.current === null) return;
    if (e.clientY - dragStartYRef.current >= 36) {
      dragStartYRef.current = null;
      triggerCut();
    }
  };

  const handlePointerUp = () => {
    dragStartYRef.current = null;
  };

  const isCut = phase === 'cutting' || phase === 'celebrated';
  const candlesLit = phase === 'wish';

  return (
    <section className="final-stage" aria-label="Final birthday surprise cake cutting">
      <CelebrationCanvas reducedMotion={prefersReducedMotion} celebrated={phase === 'celebrated'} />
      <div className="final-ambient-aura" aria-hidden="true" />

      <div className="final-content">
        {/* Interactive Birthday Cake */}
        <motion.div
          className={`cake-interactive-zone ${phase === 'readyToCut' ? 'cake-interactive-zone--cuttable' : ''}`}
          initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: prefersReducedMotion ? 0.35 : 0.8, ease: [0.22, 1, 0.36, 1] }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <svg
            viewBox="0 0 280 226"
            className="cake-svg"
            aria-label="Interactive birthday cake"
          >
            <defs>
              <linearGradient id="cakeTopTier" x1="0" y1="88" x2="0" y2="134" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#6b1d45" />
                <stop offset="100%" stopColor="#42102a" />
              </linearGradient>
              <linearGradient id="cakeBottomTier" x1="0" y1="132" x2="0" y2="190" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#7d2251" />
                <stop offset="100%" stopColor="#4b1230" />
              </linearGradient>
              <linearGradient id="icingGrad" x1="0" y1="86" x2="0" y2="164" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffd6eb" />
                <stop offset="65%" stopColor="#ff7ac3" />
                <stop offset="100%" stopColor="#ff3b9a" />
              </linearGradient>
              <linearGradient id="flameOuter" x1="0" y1="28" x2="0" y2="49" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fff3b0" />
                <stop offset="60%" stopColor="#ff9f43" />
                <stop offset="100%" stopColor="#ff4da6" />
              </linearGradient>
              <radialGradient id="candleHaloGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(255, 224, 150, 0.48)" />
                <stop offset="42%" stopColor="rgba(255, 133, 193, 0.2)" />
                <stop offset="100%" stopColor="rgba(255, 77, 166, 0)" />
              </radialGradient>
              <radialGradient id="candleCoreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(255, 245, 200, 0.72)" />
                <stop offset="55%" stopColor="rgba(255, 190, 110, 0.26)" />
                <stop offset="100%" stopColor="rgba(255, 133, 193, 0)" />
              </radialGradient>
              <clipPath id="cakeLeftHalf">
                <rect x="0" y="0" width="140" height="226" />
              </clipPath>
              <clipPath id="cakeRightHalf">
                <rect x="140" y="0" width="140" height="226" />
              </clipPath>
            </defs>

            {/* Glowing Cake Stand */}
            <ellipse cx="140" cy="196" rx="110" ry="12" fill="rgba(255, 133, 193, 0.16)" />
            <rect x="44" y="190" width="192" height="8" rx="4" fill="rgba(255, 224, 242, 0.72)" />
            <path d="M 122 198 L 158 198 L 166 216 L 114 216 Z" fill="rgba(255, 182, 219, 0.42)" />
            <rect x="98" y="214" width="84" height="6" rx="3" fill="rgba(255, 224, 242, 0.65)" />

            {/* Inner Glowing Cream Layers Revealed When Cut */}
            {isCut && (
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.45 }}
              >
                <rect x="131" y="92" width="18" height="96" rx="4" fill="#2d091d" />
                <rect x="133" y="108" width="14" height="6" rx="2" fill="#ff85c1" />
                <rect x="133" y="148" width="14" height="6" rx="2" fill="#ffd6eb" />
                <rect x="133" y="166" width="14" height="6" rx="2" fill="#ff4da6" />
              </motion.g>
            )}

            {/* Left Cake Half */}
            <motion.g
              clipPath="url(#cakeLeftHalf)"
              animate={
                isCut
                  ? { x: prefersReducedMotion ? -10 : -18, rotate: prefersReducedMotion ? 0 : -3.5 }
                  : { x: 0, rotate: 0 }
              }
              transition={{ duration: prefersReducedMotion ? 0.3 : 0.75, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: '140px 190px' }}
            >
              <CakeBody
                candlesLit={candlesLit}
                onTapCandles={candlesLit ? handleBlowCandles : undefined}
                reducedMotion={prefersReducedMotion}
              />
            </motion.g>

            {/* Right Cake Half */}
            <motion.g
              clipPath="url(#cakeRightHalf)"
              animate={
                isCut
                  ? { x: prefersReducedMotion ? 10 : 18, rotate: prefersReducedMotion ? 0 : 3.5 }
                  : { x: 0, rotate: 0 }
              }
              transition={{ duration: prefersReducedMotion ? 0.3 : 0.75, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: '140px 190px' }}
            >
              <CakeBody
                candlesLit={candlesLit}
                onTapCandles={candlesLit ? handleBlowCandles : undefined}
                reducedMotion={prefersReducedMotion}
              />
            </motion.g>

            {/* Center Cut Guide & Animated Knife */}
            {phase === 'readyToCut' && (
              <motion.line
                x1="140"
                y1="62"
                x2="140"
                y2="190"
                stroke="rgba(255, 214, 235, 0.6)"
                strokeWidth="1.8"
                strokeDasharray="5 5"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.35, 0.9, 0.35] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}

            {(phase === 'readyToCut' || phase === 'cutting') && (
              <motion.g
                initial={{ y: -22, opacity: 0 }}
                animate={
                  phase === 'cutting'
                    ? { y: 120, opacity: [1, 1, 0] }
                    : { y: [0, 10, 0], opacity: 1 }
                }
                transition={
                  phase === 'cutting'
                    ? { duration: prefersReducedMotion ? 0.3 : 0.65, ease: [0.22, 1, 0.36, 1] }
                    : {
                        opacity: { duration: 0.45 },
                        y: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
                      }
                }
              >
                {/* Sleek Silver-Pink Cake Knife */}
                <path
                  d="M 137 14 L 143 14 L 142 54 L 138 54 Z"
                  fill="#f8e6f0"
                  stroke="#ff85c1"
                  strokeWidth="1"
                />
                <rect x="136.5" y="4" width="7" height="12" rx="3.5" fill="#ff4da6" />
              </motion.g>
            )}
          </svg>
        </motion.div>

        {/* Phase Actions / Final Birthday Ending */}
        <AnimatePresence mode="wait">
          {phase === 'wish' && (
            <motion.div
              key="phase-wish"
              className="final-prompt-block"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.25 } }}
              transition={{ duration: 0.55 }}
            >
              <p className="final-prompt-text">{wishPrompt}</p>
              <motion.button
                type="button"
                className="surprise-cta-button final-action-btn"
                onClick={handleBlowCandles}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
              >
                <Flame size={16} />
                <span>{blowButtonLabel}</span>
              </motion.button>
            </motion.div>
          )}

          {phase === 'readyToCut' && (
            <motion.div
              key="phase-cut"
              className="final-prompt-block"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.25 } }}
              transition={{ duration: 0.55 }}
            >
              <p className="final-prompt-text">{cutPrompt}</p>
              <motion.button
                type="button"
                className="surprise-cta-button final-action-btn"
                onClick={triggerCut}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
              >
                <Utensils size={16} />
                <span>{cutButtonLabel}</span>
              </motion.button>
            </motion.div>
          )}

          {phase === 'celebrated' && (
            <motion.div
              key="phase-ended"
              className="final-ending-block"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.4 : 0.85, ease: [0.22, 1, 0.36, 1] }}
              aria-live="polite"
            >
              <h1 className="final-ending-title">
                <span>{endingTitle}</span>
                {endingEmoji && (
                  <span className="final-ending-emoji" aria-hidden="true">
                    {endingEmoji}
                  </span>
                )}
              </h1>
              <p className="final-ending-message">{endingMessage}</p>
              {endingSignoff && <p className="final-ending-signoff">{endingSignoff}</p>}

              {onReplay && (
                <motion.button
                  type="button"
                  className="final-replay-btn"
                  onClick={onReplay}
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                >
                  <RotateCcw size={14} />
                  <span>{replayLabel}</span>
                  <Sparkles size={14} />
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
