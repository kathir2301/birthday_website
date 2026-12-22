import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { birthdayData } from '../data/birthdayData';

function createDreamySprites() {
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

function DreamyBokehCanvas({ reducedMotion }) {
  const canvasRef = useRef(null);
  const reducedRef = useRef(reducedMotion);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const sprites = createDreamySprites();
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const orbs = [];
    const sparkles = [];
    let rafId = 0;
    let resizeTimer = 0;
    let lastTime = performance.now();

    const seed = () => {
      orbs.length = 0;
      sparkles.length = 0;
      const isMobile = width < 640;
      const count = isMobile ? 30 : 52;
      const sparkleCount = isMobile ? 18 : 34;

      for (let i = 0; i < count; i += 1) {
        orbs.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 9,
          vy: -(6 + Math.random() * 14),
          radius: 5 + Math.random() * 12,
          alpha: 0.2 + Math.random() * 0.35,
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
    window.addEventListener('resize', handleResize, { passive: true });

    const draw = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now / 1000;
      const isReduced = reducedRef.current;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < orbs.length; i += 1) {
        const o = orbs[i];
        if (!isReduced) {
          o.x += (o.vx + Math.sin(t * o.swayFreq + o.swayPhase) * 8) * dt;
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

      ctx.fillStyle = '#fff2f8';
      for (let i = 0; i < sparkles.length; i += 1) {
        const sp = sparkles[i];
        if (!isReduced) {
          sp.y += sp.vy * dt;
          if (sp.y < -10) {
            sp.y = height + 10;
            sp.x = Math.random() * width;
          }
        }
        const twinkle = isReduced
          ? 0.4
          : Math.max(0.06, 0.5 + 0.5 * Math.sin(t * sp.freq + sp.phase));
        ctx.globalAlpha = Math.min(1, twinkle * 0.68);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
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
    };
  }, []);

  return <canvas ref={canvasRef} className="describe-intro-canvas" aria-hidden="true" />;
}

export default function DescribeIntro({ onComplete }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { title, durationMs } = birthdayData.describeIntro;
  const durationSec = (prefersReducedMotion ? 2000 : durationMs) / 1000;
  const hasCompletedRef = useRef(false);

  const handleComplete = () => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    onComplete?.();
  };

  return (
    <section className="describe-intro-stage" aria-label={title}>
      <DreamyBokehCanvas reducedMotion={prefersReducedMotion} />
      <div className="describe-intro-aura" aria-hidden="true" />

      <div className="describe-intro-content">
        <motion.h1
          className="describe-intro-title"
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.9, y: 14 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: [0, 1, 1, 0] }
              : { opacity: [0, 1, 1, 0], scale: [0.9, 1, 1.02, 1.05], y: [14, 0, 0, -8] }
          }
          transition={{
            duration: durationSec,
            times: [0, 0.28, 0.74, 1],
            ease: 'easeInOut',
          }}
          onAnimationComplete={handleComplete}
        >
          {title}
        </motion.h1>

        <motion.div
          className="describe-intro-line"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: [0, 1, 1, 0.3], opacity: [0, 0.9, 0.9, 0] }}
          transition={{
            duration: durationSec,
            times: [0.06, 0.34, 0.72, 1],
            ease: 'easeInOut',
          }}
          aria-hidden="true"
        />
      </div>
    </section>
  );
}
