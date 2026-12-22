import { useEffect, useRef } from 'react';

const DEFAULT_RAIN_PHRASE = 'HAPPY BIRTHDAY ';

const TRAIL_PALETTE = [
  '#ff1e8a', // hot pink
  '#e6007a', // magenta
  '#ff4da6', // neon pink
  '#ff85c1', // light pink
  '#ff2a95', // vivid pink
];

const HIGHLIGHT_COLORS = ['#fff0f7', '#ffd6eb', '#ffb8de'];

function cellSeed(streamId, row) {
  let x = (streamId * 374761393 + row * 668265263) | 0;
  x = ((x ^ (x >>> 13)) * 1274126177) | 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function createGlowSprites() {
  const colors = [
    { core: 'rgba(255, 244, 250, 0.95)', mid: 'rgba(255, 133, 193, 0.6)', outer: 'rgba(255, 30, 138, 0)' },
    { core: 'rgba(255, 214, 235, 0.92)', mid: 'rgba(255, 77, 166, 0.55)', outer: 'rgba(230, 0, 122, 0)' },
    { core: 'rgba(244, 184, 255, 0.88)', mid: 'rgba(201, 72, 186, 0.48)', outer: 'rgba(130, 18, 138, 0)' },
  ];

  return colors.map((stops) => {
    const size = 36;
    const offscreen = document.createElement('canvas');
    offscreen.width = size;
    offscreen.height = size;
    const octx = offscreen.getContext('2d');
    const center = size / 2;
    const grad = octx.createRadialGradient(center, center, 0.5, center, center, center);
    grad.addColorStop(0, stops.core);
    grad.addColorStop(0.3, stops.mid);
    grad.addColorStop(1, stops.outer);
    octx.fillStyle = grad;
    octx.fillRect(0, 0, size, size);
    return offscreen;
  });
}

function createStreams(width, height, phraseLen, startFromTop = true) {
  const isCompact = width < 640 || height < 500;
  const streamCount = isCompact
    ? Math.max(68, Math.min(125, Math.round(width / 5.2)))
    : Math.max(185, Math.min(320, Math.round(width / 5.0)));

  const slotWidth = width / streamCount;
  const streams = [];

  for (let i = 0; i < streamCount; i += 1) {
    const layerRoll = Math.random();
    const layer = layerRoll < 0.34 ? 0 : layerRoll < 0.72 ? 1 : 2;

    const fontSize = isCompact
      ? layer === 0
        ? 9
        : layer === 1
          ? 11
          : 13
      : layer === 0
        ? 11
        : layer === 1
          ? 13
          : 15;

    const stepY = Math.round(fontSize * 1.24);
    const trailLength =
      layer === 0
        ? 16 + ((Math.random() * 18) | 0)
        : layer === 1
          ? 18 + ((Math.random() * 20) | 0)
          : 16 + ((Math.random() * 18) | 0);

    const speed =
      layer === 0
        ? 46 + Math.random() * 44
        : layer === 1
          ? 76 + Math.random() * 68
          : 112 + Math.random() * 86;

    const baseOpacity =
      layer === 0
        ? 0.28 + Math.random() * 0.22
        : layer === 1
          ? 0.48 + Math.random() * 0.28
          : 0.74 + Math.random() * 0.26;

    const jitter = (Math.random() - 0.5) * slotWidth * 0.78;
    const x = Math.max(2, Math.min(width - fontSize, i * slotWidth + slotWidth * 0.5 + jitter));

    const totalSpan = height + trailLength * stepY;
    const headY = startFromTop
      ? -stepY - Math.random() * height * 0.35
      : -trailLength * stepY * 0.25 + Math.random() * totalSpan;

    streams.push({
      id: i + 1,
      x,
      headY,
      speed,
      trailLength,
      fontSize,
      stepY,
      font: `600 ${fontSize}px "JetBrains Mono", monospace`,
      baseOpacity,
      color: TRAIL_PALETTE[(Math.random() * TRAIL_PALETTE.length) | 0],
      headColor: HIGHLIGHT_COLORS[(Math.random() * HIGHLIGHT_COLORS.length) | 0],
      layer,
      phraseOffset: (Math.random() * phraseLen) | 0,
      hasReachedBottom: false,
    });
  }

  streams.sort((a, b) => a.fontSize - b.fontSize);
  return streams;
}

function resetStream(stream, width, phraseLen) {
  stream.trailLength = 16 + ((Math.random() * 20) | 0);
  stream.headY = -Math.random() * stream.stepY * 6;
  stream.speed =
    stream.layer === 0
      ? 46 + Math.random() * 44
      : stream.layer === 1
        ? 76 + Math.random() * 68
        : 112 + Math.random() * 86;
  stream.color = TRAIL_PALETTE[(Math.random() * TRAIL_PALETTE.length) | 0];
  stream.headColor = HIGHLIGHT_COLORS[(Math.random() * HIGHLIGHT_COLORS.length) | 0];
  stream.phraseOffset = (Math.random() * phraseLen) | 0;
  stream.x = Math.max(2, Math.min(width - stream.fontSize, stream.x));
}

export default function MatrixRain({
  rainPhrase = DEFAULT_RAIN_PHRASE,
  phase = 'rain', // 'rain' | 'dissolve' | 'romantic' | 'exiting'
  dissolveDurationMs = 1400,
  reducedMotion = false,
  onRainReachedBottom,
  onTransitionComplete,
}) {
  const canvasRef = useRef(null);
  const phraseRef = useRef(rainPhrase || DEFAULT_RAIN_PHRASE);
  const phaseRef = useRef(phase);
  const dissolveDurationRef = useRef(dissolveDurationMs);
  const reducedMotionRef = useRef(reducedMotion);
  const onRainReachedBottomRef = useRef(onRainReachedBottom);
  const onCompleteRef = useRef(onTransitionComplete);

  useEffect(() => {
    phraseRef.current = rainPhrase || DEFAULT_RAIN_PHRASE;
  }, [rainPhrase]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    dissolveDurationRef.current = dissolveDurationMs;
  }, [dissolveDurationMs]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onRainReachedBottomRef.current = onRainReachedBottom;
  }, [onRainReachedBottom]);

  useEffect(() => {
    onCompleteRef.current = onTransitionComplete;
  }, [onTransitionComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const glowSprites = createGlowSprites();
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let streams = [];
    const particles = [];
    const sparkles = [];
    let ambientSpawnAcc = 0;
    let dissolveProgress = 0;
    let romanticMix = 0;
    let exitMix = 0;
    let bottomReachedCount = 0;
    let hasNotifiedBottom = false;
    let elapsedTotal = 0;
    let completed = false;
    let rafId = 0;
    let lastTime = performance.now();

    const seedSparkles = () => {
      sparkles.length = 0;
      const count = width < 640 ? 28 : 56;
      for (let i = 0; i < count; i += 1) {
        sparkles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vy: -(4 + Math.random() * 10),
          size: 1.3 + Math.random() * 2.2,
          twinkleFreq: 1.3 + Math.random() * 2.2,
          twinklePhase: Math.random() * Math.PI * 2,
          isStar: Math.random() < 0.35,
        });
      }
    };

    const configureCanvas = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!hasNotifiedBottom) {
        bottomReachedCount = 0;
      }
      streams = createStreams(
        width,
        height,
        phraseRef.current.length,
        !hasNotifiedBottom && !reducedMotionRef.current
      );
      seedSparkles();
    };

    configureCanvas();

    let resizeTimer = 0;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        configureCanvas();
      }, 100);
    };

    window.addEventListener('resize', handleResize, { passive: true });

    const spawnParticle = (x, y, sizeScale = 1, burst = false) => {
      if (particles.length > 140) return;
      particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * (burst ? 26 : 16),
        vy: -(12 + Math.random() * (burst ? 36 : 24)),
        radius: (5 + Math.random() * 11) * sizeScale,
        alpha: 0,
        maxAlpha: 0.32 + Math.random() * 0.42,
        life: 0,
        maxLife: 2.2 + Math.random() * 2.4,
        spriteIdx: (Math.random() * glowSprites.length) | 0,
        swayFreq: 0.9 + Math.random() * 1.6,
        swayPhase: Math.random() * Math.PI * 2,
      });
    };

    const drawFrame = (now) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastTime = now;
      elapsedTotal += dt;
      const t = now / 1000;

      const phrase = phraseRef.current;
      const phraseLen = phrase.length;
      const currentPhase = phaseRef.current;
      const isDissolving = currentPhase === 'dissolve';
      const isRomantic = currentPhase === 'romantic';
      const isExiting = currentPhase === 'exiting';
      const isReduced = reducedMotionRef.current;

      if (isDissolving) {
        const durationSec = Math.max(0.5, dissolveDurationRef.current / 1000);
        dissolveProgress = Math.min(1, dissolveProgress + dt / durationSec);
        romanticMix = Math.min(0.45, dissolveProgress * 0.45);
      } else if (isRomantic) {
        romanticMix = Math.min(1, romanticMix + dt * 1.2);
      } else if (isExiting) {
        romanticMix = 1;
        exitMix = Math.min(1, exitMix + dt * 1.15);
      }

      ctx.clearRect(0, 0, width, height);

      // Continuous rain intensity: full in Page 01, balanced in Page 02 so white-pink type pops cleanly, dims on exit to Page 03
      const rainOpacityScale = lerp(1.0, 0.62, romanticMix) * lerp(1.0, 0.14, exitMix);
      const motionFactor = isReduced ? 0.08 : lerp(1.0, 0.82, romanticMix);

      // Pass 1: Trailing "HAPPY BIRTHDAY" letters
      let currentFont = '';
      ctx.textBaseline = 'top';
      ctx.shadowBlur = 0;

      for (let s = 0; s < streams.length; s += 1) {
        const stream = streams[s];

        stream.headY += stream.speed * dt * motionFactor;

        if (!stream.hasReachedBottom && stream.headY >= height) {
          stream.hasReachedBottom = true;
          bottomReachedCount += 1;
        }

        if (stream.headY - stream.trailLength * stream.stepY > height + stream.stepY) {
          resetStream(stream, width, phraseLen);
        }

        if (stream.font !== currentFont) {
          currentFont = stream.font;
          ctx.font = currentFont;
        }

        const headRow = Math.floor(stream.headY / stream.stepY);
        const len = stream.trailLength;

        for (let i = 1; i < len; i += 1) {
          const row = headRow - i;
          const charY = row * stream.stepY;
          if (charY < -stream.stepY || charY > height + stream.stepY) continue;

          const phraseIdx = (((row + stream.phraseOffset) % phraseLen) + phraseLen) % phraseLen;
          const ch = phrase[phraseIdx];
          if (ch === ' ') continue;

          const seed = cellSeed(stream.id, row);
          const falloff = 1 - i / len;
          const alpha = Math.pow(falloff, 1.5) * stream.baseOpacity * rainOpacityScale;

          if (alpha < 0.025) continue;

          ctx.globalAlpha = Math.min(1, alpha);
          if (i < 4 && seed > 0.85) {
            ctx.fillStyle = '#ffd6eb';
          } else {
            ctx.fillStyle = stream.color;
          }
          ctx.fillText(ch, stream.x, charY);
        }
      }

      // Pass 2: Bright leading characters with soft pink glow
      ctx.shadowColor = '#ff4da6';
      ctx.shadowBlur = isDissolving ? 14 : 10;

      for (let s = 0; s < streams.length; s += 1) {
        const stream = streams[s];
        const headRow = Math.floor(stream.headY / stream.stepY);
        const headY = headRow * stream.stepY;
        if (headY < -stream.stepY || headY > height + stream.stepY) continue;

        const phraseIdx = (((headRow + stream.phraseOffset) % phraseLen) + phraseLen) % phraseLen;
        const ch = phrase[phraseIdx];
        if (ch === ' ') continue;

        if (stream.font !== currentFont) {
          currentFont = stream.font;
          ctx.font = currentFont;
        }

        const subRowFade = 0.45 + 0.55 * (stream.headY / stream.stepY - headRow);
        const headAlpha = Math.min(
          1,
          (0.68 + stream.layer * 0.16) * subRowFade * rainOpacityScale
        );
        if (headAlpha < 0.03) continue;

        ctx.globalAlpha = headAlpha;
        ctx.fillStyle = stream.headColor;
        ctx.fillText(ch, stream.x, headY);
      }

      ctx.shadowBlur = 0;

      // Pass 3: Soft pink glowing particles & sparkles (introduced in dissolve, sustained in Page 02 & exit)
      if (isDissolving || isRomantic || isExiting) {
        const targetSpawnRate = isDissolving
          ? (isReduced ? 12 : 45) * (0.3 + dissolveProgress)
          : isReduced
            ? 6
            : 24;

        ambientSpawnAcc += targetSpawnRate * dt;
        while (ambientSpawnAcc >= 1) {
          ambientSpawnAcc -= 1;
          spawnParticle(
            Math.random() * width,
            isDissolving ? Math.random() * height : height + 12,
            0.85 + Math.random() * 0.65,
            isDissolving
          );
        }
      }

      if (particles.length > 0) {
        ctx.globalCompositeOperation = 'lighter';
        for (let p = particles.length - 1; p >= 0; p -= 1) {
          const pt = particles[p];
          pt.life += dt;
          if (pt.life >= pt.maxLife) {
            particles.splice(p, 1);
            continue;
          }

          const progress = pt.life / pt.maxLife;
          const fadeIn = Math.min(1, progress / 0.22);
          const fadeOut = 1 - Math.pow(progress, 1.35);
          pt.alpha = pt.maxAlpha * fadeIn * fadeOut;

          if (!isReduced) {
            pt.x += (pt.vx + Math.sin(t * pt.swayFreq + pt.swayPhase) * 10) * dt;
            pt.y += pt.vy * dt;
          }

          const diameter = pt.radius * 2;
          ctx.globalAlpha = Math.min(1, pt.alpha);
          ctx.drawImage(
            glowSprites[pt.spriteIdx],
            pt.x - pt.radius,
            pt.y - pt.radius,
            diameter,
            diameter
          );
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      // Pass 4: Tiny twinkling sparkles in romantic & exiting phases
      const sparkleAlphaFactor = isDissolving
        ? dissolveProgress * 0.65
        : isRomantic || isExiting
          ? 1
          : 0;

      if (sparkleAlphaFactor > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#fff0f8';
        ctx.strokeStyle = 'rgba(255, 214, 235, 0.9)';
        ctx.lineWidth = 1;

        for (let i = 0; i < sparkles.length; i += 1) {
          const sp = sparkles[i];
          if (!isReduced) {
            sp.y += sp.vy * dt;
            if (sp.y < -12) {
              sp.y = height + 12;
              sp.x = Math.random() * width;
            }
          }

          const twinkle = isReduced
            ? 0.45
            : Math.max(0.05, 0.5 + 0.5 * Math.sin(t * sp.twinkleFreq + sp.twinklePhase));
          ctx.globalAlpha = twinkle * 0.78 * sparkleAlphaFactor;

          if (sp.isStar) {
            const arm = sp.size * 2.2;
            ctx.beginPath();
            ctx.moveTo(sp.x - arm, sp.y);
            ctx.lineTo(sp.x + arm, sp.y);
            ctx.moveTo(sp.x, sp.y - arm);
            ctx.lineTo(sp.x, sp.y + arm);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      ctx.globalAlpha = 1;

      if (!hasNotifiedBottom) {
        const requiredStreamsAtBottom = Math.max(8, Math.round(streams.length * 0.12));
        const reducedReady = isReduced && elapsedTotal >= 1.0;
        if (bottomReachedCount >= requiredStreamsAtBottom || reducedReady) {
          hasNotifiedBottom = true;
          onRainReachedBottomRef.current?.();
        }
      }

      if (isDissolving && dissolveProgress >= 1 && !completed) {
        completed = true;
        onCompleteRef.current?.();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="matrix-canvas" aria-hidden="true" />;
}
