import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { birthdayData } from '../data/birthdayData';

// Original Animated ASCII Portrait parameters preserved faithfully
const RAMP = '  .:-~=+*?!7%8@0';
const FONT = "'Courier New', ui-monospace, Menlo, monospace";
const CHAR_ASPECT = 0.6;
const CHAR_SIZE = 9.5;
const SPHERE_SECONDS = 1.7;
const MORPH_WAVE_SECONDS = 2.5;
const CELL_TRAVEL_SECONDS = 1.15;
const TOTAL_INTRO = SPHERE_SECONDS + MORPH_WAVE_SECONDS + CELL_TRAVEL_SECONDS;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const smoother = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const hash = (a, b, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

const pointInPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
};

function blinkAmount(t) {
  const period = 4.2;
  const n = Math.floor(t / period);
  const local = t - n * period - hash(n, 3) * 1.5;
  const one = (x) => (x > 0 && x < 0.22 ? Math.sin((x / 0.22) * Math.PI) : 0);
  return Math.max(one(local), hash(n, 9) > 0.7 ? one(local - 0.3) : 0);
}

export default function ASCIIReveal({ onComplete }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { imageSrc, settings: initialSettings, hint, buttonLabel } = birthdayData.asciiPortrait;

  const canvasRef = useRef(null);
  const reducedMotionRef = useRef(prefersReducedMotion);
  const hasNavigatedRef = useRef(false);
  const exitTimerRef = useRef(0);

  const [showControls, setShowControls] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion;
  }, [prefersReducedMotion]);

  useEffect(() => {
    return () => {
      window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageSrc) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const settings = initialSettings || {};
    let isDisposed = false;
    let image = null;
    let cells = [];
    let grid = [];
    let eyes = [];
    let cols = 0;
    let rows = 0;
    let cellW = 0;
    let cellH = 0;
    let offsetX = 0;
    let offsetY = 0;
    let stage = { x: 0, y: 0, w: 0, h: 0 };
    let mouseRadius = 180;
    let grain = null;
    let startTime = performance.now();
    let controlsTriggered = false;
    let rafId = 0;
    let resizeTimer = 0;

    const mouse = { x: 0, y: 0, sx: 0, sy: 0, active: false, presence: 0 };
    const gaze = { x: 0, y: 0 };
    const ripples = [];

    const bloom = document.createElement('canvas');
    const bctx = bloom.getContext('2d');

    function addFlyaways() {
      const SUB = 4;
      const w = cols * SUB;
      const h = rows * SUB;
      const hi = document.createElement('canvas');
      hi.width = w;
      hi.height = h;
      const hctx = hi.getContext('2d', { willReadFrequently: true });
      hctx.drawImage(image, 0, 0, w, h);
      const d = hctx.getImageData(0, 0, w, h).data;
      const dark = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i += 1) {
        const j = i * 4;
        if (d[j + 3] < 128) continue;
        if ((0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]) / 255 < 0.8) dark[i] = 1;
      }

      const face = settings.face || { x: 0.5 };
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (grid[r][c]) continue;
          let touching = false;
          for (let y = r - 1; y <= r + 1 && !touching; y += 1) {
            for (let x = c - 1; x <= c + 1; x += 1) {
              if (grid[y]?.[x]) {
                touching = true;
                break;
              }
            }
          }
          if (touching) continue;

          let n = 0;
          let R = 0;
          let G = 0;
          let B = 0;
          for (let y = r * SUB; y < (r + 1) * SUB; y += 1) {
            for (let x = c * SUB; x < (c + 1) * SUB; x += 1) {
              const i = y * w + x;
              if (dark[i]) {
                n += 1;
                R += d[i * 4];
                G += d[i * 4 + 1];
                B += d[i * 4 + 2];
              }
            }
          }

          const cover = n / (SUB * SUB);
          if (cover < 0.06 || cover > 0.55) continue;

          let m = 0;
          let sx = 0;
          let sy = 0;
          let sxx = 0;
          let syy = 0;
          let sxy = 0;
          for (let y = (r - 1) * SUB; y < (r + 2) * SUB; y += 1) {
            for (let x = (c - 1) * SUB; x < (c + 2) * SUB; x += 1) {
              if (x < 0 || y < 0 || x >= w || y >= h || !dark[y * w + x]) continue;
              const X = x * CHAR_ASPECT;
              const Y = y;
              m += 1;
              sx += X;
              sy += Y;
              sxx += X * X;
              syy += Y * Y;
              sxy += X * Y;
            }
          }

          const mx = sx / m;
          const my = sy / m;
          const cxx = sxx / m - mx * mx;
          const cyy = syy / m - my * my;
          const cxy = sxy / m - mx * my;
          const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
          const spread = Math.sqrt((cxx - cyy) ** 2 + 4 * cxy * cxy) / (cxx + cyy + 1e-6);
          let ch = '~';
          if (spread > 0.35) {
            const a = ((angle % Math.PI) + Math.PI) % Math.PI;
            ch =
              a < Math.PI / 8 || a > (7 * Math.PI) / 8
                ? '-'
                : a < (3 * Math.PI) / 8
                  ? '\\'
                  : a < (5 * Math.PI) / 8
                    ? '|'
                    : '/';
          }
          const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
          cells.push({
            c,
            r,
            R: R / n,
            G: G / n,
            B: B / n,
            lum: 0.3,
            wisp: ch,
            fade: clamp(cover * 2.2, 0.25, 0.85),
            hair: 1,
            strand,
            body: r / rows,
            sPhase: hash(strand, 1) * 6.283,
            sSpeed: 0.6 + hash(strand, 2) * 0.8,
            sAmp:
              (0.7 + hash(strand, 3) * 0.8) *
              (0.4 + 0.6 * smooth(face.x - 0.05, face.x + 0.3, c / cols)),
            seed: hash(r, c, 7),
          });
        }
      }
    }

    function assignSphereCoords() {
      const total = cells.length || 1;
      const order = cells
        .map((_, i) => i)
        .sort((a, b) => cells[a].r - cells[b].r || cells[a].c - cells[b].c);
      const golden = Math.PI * (3 - Math.sqrt(5));
      order.forEach((idx, rank) => {
        const k = cells[idx];
        const sy = 1 - ((rank + 0.5) / total) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - sy * sy));
        const theta = rank * golden;
        k.sx = Math.cos(theta) * rad;
        k.sy = sy;
        k.sz = Math.sin(theta) * rad;
        k.morphStart =
          SPHERE_SECONDS + (k.r / (rows || 1)) * MORPH_WAVE_SECONDS + k.seed * 0.14;
      });
    }

    function applyTheme() {
      for (const cell of cells) {
        const { lum, R, G, B } = cell;
        const n = clamp((lum - 0.04) / 0.92, 0, 1);
        const ink = (0.2 + 0.8 * Math.pow(n, 0.85)) * (0.45 + 0.55 * cell.fade);
        cell.ink = ink;
        cell.ch =
          cell.wisp || RAMP[clamp(Math.round(ink * (RAMP.length - 1)), 0, RAMP.length - 1)];

        const grey = (R + G + B) / 3;
        const sat = 1.35;
        let r = grey + (R - grey) * sat;
        let g = grey + (G - grey) * sat;
        let b = grey + (B - grey) * sat;
        const m = Math.max(r, g, b, 1);
        const value = 120 + ink * 135;
        r = clamp((r / m) * value, 0, 255) | 0;
        g = clamp((g / m) * value, 0, 255) | 0;
        b = clamp((b / m) * value, 0, 255) | 0;
        cell.color = `rgb(${r},${g},${b})`;
      }

      const grainCanvas = document.createElement('canvas');
      grainCanvas.width = 160;
      grainCanvas.height = 160;
      const gctx = grainCanvas.getContext('2d');
      const imgData = gctx.createImageData(160, 160);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const v = Math.random() * 255;
        imgData.data[i] = v;
        imgData.data[i + 1] = v;
        imgData.data[i + 2] = v;
        imgData.data[i + 3] = 255;
      }
      gctx.putImageData(imgData, 0, 0);
      grain = ctx.createPattern(grainCanvas, 'repeat');
    }

    function buildEyes() {
      eyes = (settings.eyes || []).map((e) => {
        const cx = e.x * cols;
        const cy = e.y * rows;
        const rx = (e.w * cols) / 2;
        const ry = Math.max((e.h * rows) / 2, 1.5);
        const list = [];
        for (let r = Math.floor(cy - ry); r <= Math.ceil(cy + ry); r += 1) {
          for (let c = Math.floor(cx - rx); c <= Math.ceil(cx + rx); c += 1) {
            const cell = grid[r] && grid[r][c];
            if (!cell) continue;
            const u = (c - cx) / rx;
            const v = (r - cy) / ry;
            if (u * u + v * v <= 1) {
              cell.eye = { u, v };
              list.push(cell);
            }
          }
        }
        const lid = grid[Math.round(cy - ry - 1.5)]?.[Math.round(cx)] || list[0];
        for (const cell of list) cell.eye.lid = lid;
        return { cells: list, cx, cy, rx, ry };
      });
    }

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(1, window.innerWidth);
      const H = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stage = { x: 0, y: 0, w: W, h: H };
      if (!image) return;

      const imgAspect = image.width / image.height;
      const portraitH =
        W >= H
          ? stage.h * (imgAspect > 1 ? 1.0 : 1.1)
          : Math.min(stage.h * 0.9, (stage.w * 0.96) / imgAspect);
      rows = clamp(Math.round(portraitH / CHAR_SIZE), 40, 130);
      cols = Math.round((rows * imgAspect) / CHAR_ASPECT);
      cellH = portraitH / rows;
      cellW = cellH * CHAR_ASPECT;
      offsetX = stage.x + (stage.w - cols * cellW) / 2;
      offsetY = W >= H ? stage.y + stage.h * 0.04 : stage.y + (stage.h - rows * cellH) / 2;
      mouseRadius = Math.max(100, stage.h * 0.16);

      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(image, 0, 0, cols, rows);
      const px = octx.getImageData(0, 0, cols, rows).data;

      const lumAt = (c, r) => {
        const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
        return (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
      };
      const localMean = (c, r) => {
        let sum = 0;
        let n = 0;
        for (let y = r - 2; y <= r + 2; y += 1) {
          for (let x = c - 4; x <= c + 4; x += 1) {
            sum += lumAt(x, y);
            n += 1;
          }
        }
        return sum / n;
      };

      const isBackdrop = (c, r) => {
        const j = (r * cols + c) * 4;
        if (px[j + 3] < 200) return true;
        const sat =
          Math.max(px[j], px[j + 1], px[j + 2]) - Math.min(px[j], px[j + 1], px[j + 2]);
        return lumAt(c, r) > 0.8 && sat < 30;
      };

      const bgMask = new Uint8Array(cols * rows);
      const stack = [];
      for (let c = 0; c < cols; c += 1) stack.push(c, 0, c, rows - 1);
      for (let r = 0; r < rows; r += 1) stack.push(0, r, cols - 1, r);
      while (stack.length) {
        const r = stack.pop();
        const c = stack.pop();
        if (c < 0 || r < 0 || c >= cols || r >= rows || bgMask[r * cols + c] || !isBackdrop(c, r)) {
          continue;
        }
        bgMask[r * cols + c] = 1;
        stack.push(c + 1, r, c - 1, r, c, r + 1, c, r - 1);
      }
      const bgAt = (c, r) =>
        c < 0 || r < 0 || c >= cols || r >= rows ? r < rows : bgMask[r * cols + c];

      const hand = settings.hand && settings.hand.length > 2 ? settings.hand : null;
      const fingers = (settings.fingers || []).map((line) =>
        line.map(([x, y]) => [x * cols, y * rows])
      );
      const distToLine = (c, r, pts) => {
        let best = 1e9;
        let bestU = 0;
        let total = 0;
        let run = 0;
        for (let i = 1; i < pts.length; i += 1) {
          total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        }
        for (let i = 1; i < pts.length; i += 1) {
          const [ax, ay] = pts[i - 1];
          const [bx, by] = pts[i];
          const dx = bx - ax;
          const dy = by - ay;
          const len2 = dx * dx + dy * dy;
          const len = Math.sqrt(len2);
          const k = clamp(((c - ax) * dx + (r - ay) * dy) / len2, 0, 1);
          const d = Math.hypot((ax + dx * k - c) * CHAR_ASPECT, ay + dy * k - r);
          if (d < best) {
            best = d;
            bestU = (run + k * len) / total;
          }
          run += len;
        }
        return [best, bestU];
      };

      const face = settings.face || { x: 0.5, y: 0.35, w: 0.22, h: 0.28 };
      const fcx = face.x * cols;
      const fcy = face.y * rows;
      cells = [];
      grid = Array.from({ length: rows }, () => new Array(cols).fill(null));

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const i = (r * cols + c) * 4;
          if (bgAt(c, r) || bgAt(c - 1, r) || bgAt(c + 1, r) || bgAt(c, r - 1) || bgAt(c, r + 1)) {
            continue;
          }
          const R = px[i];
          const G = px[i + 1];
          const B = px[i + 2];
          const base = lumAt(c, r);
          const detail = base - localMean(c, r);
          const inHand = hand && pointInPoly(c / cols, r / rows, hand);
          const lum = clamp(base + detail * 1.6, 0, 1);

          const cell = { c, r, R, G, B, lum };
          const fd = Math.hypot((c - fcx) / (face.w * cols), (r - fcy) / (face.h * rows));
          const onBody = (settings.body || []).some((poly) =>
            pointInPoly(c / cols, r / rows, poly)
          );
          cell.hair =
            fd > 1 && lum < 0.33 && !onBody
              ? clamp((fd - 1) * 1.4, 0, 1) * smooth(fcy - face.h * rows, rows * 0.7, r)
              : 0;
          cell.body = r / rows;
          cell.seed = hash(r, c, 7);

          if (inHand && fingers.length) {
            let d1 = 1e9;
            let d2 = 1e9;
            let best = -1;
            let along = 0;
            fingers.forEach((line, fi) => {
              const [d, u] = distToLine(c, r, line);
              if (d < d1) {
                d2 = d1;
                d1 = d;
                best = fi;
                along = u;
              } else if (d < d2) {
                d2 = d;
              }
            });
            if (d1 < 2.2) {
              cell.finger = best;
              cell.along = along;
              cell.crease = d2 - d1 < 0.6;
              cell.core = d1 < 0.7;
            }
          }

          if (cell.hair) {
            const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
            cell.sPhase = hash(strand, 1) * 6.283;
            cell.sSpeed = 0.6 + hash(strand, 2) * 0.8;
            cell.strand = strand;
            cell.windSide = smooth(face.x - 0.05, face.x + 0.3, c / cols);
          }
          cells.push(cell);
          grid[r][c] = cell;
        }
      }

      const sorted = cells.map((k) => k.lum).sort((a, b) => a - b);
      const lo = sorted[Math.floor(sorted.length * 0.03)] || 0;
      const hi = sorted[Math.floor(sorted.length * 0.97)] || 1;
      for (const k of cells) {
        if (!k.hand) k.lum = clamp((k.lum - lo) / (hi - lo || 1), 0, 1);
      }

      const FEATHER = Math.round(60 / cellH);
      const dist = new Float32Array(cols * rows).fill(FEATHER);
      const queue = [];
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const i = r * cols + c;
          if (bgMask[i]) {
            dist[i] = 0;
            queue.push(i);
          } else {
            const edge = Math.min(c + 1, cols - c, r + 1, rows - r);
            if (edge < FEATHER) {
              dist[i] = edge;
              queue.push(i);
            }
          }
        }
      }
      for (let q = 0; q < queue.length; q += 1) {
        const i = queue[q];
        const c = i % cols;
        const r = (i / cols) | 0;
        const d = dist[i] + 1;
        if (d >= FEATHER) continue;
        const neighbors = [
          c > 0 ? i - 1 : -1,
          c < cols - 1 ? i + 1 : -1,
          r > 0 ? i - cols : -1,
          r < rows - 1 ? i + cols : -1,
        ];
        for (const j of neighbors) {
          if (j >= 0 && dist[j] > d) {
            dist[j] = d;
            queue.push(j);
          }
        }
      }
      for (const k of cells) {
        const f = smooth(0, FEATHER, dist[k.r * cols + k.c]);
        k.fade = f;
        if (k.hair) {
          const loose = f < 0.9;
          const active = hash(k.strand, 4) > 0.75 || (loose && hash(k.strand, 5) > 0.4);
          k.sAmp = active ? (0.6 + hash(k.strand, 3) * 0.9) * (0.3 + 0.7 * k.windSide) : 0.08;
        }
      }

      addFlyaways();
      assignSphereCoords();
      applyTheme();
      buildEyes();
    }

    function drawBloom(W, H) {
      const bw = Math.ceil(W / 3);
      const bh = Math.ceil(H / 3);
      if (bloom.width !== bw || bloom.height !== bh) {
        bloom.width = bw;
        bloom.height = bh;
      }
      bctx.drawImage(canvas, 0, 0, bloom.width, bloom.height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
      ctx.filter = 'blur(5px)';
      ctx.drawImage(bloom, 0, 0, W, H);
      ctx.restore();
    }

    function drawLens(t) {
      const S = stage;
      const cx = S.x + S.w / 2;
      const cy = S.y + S.h / 2;
      const vig = ctx.createRadialGradient(cx, cy, S.h * 0.45, cx, cy, S.w * 0.66);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = vig;
      ctx.fillRect(S.x, S.y, S.w, S.h);

      if (grain) {
        ctx.save();
        ctx.globalAlpha = 0.05;
        ctx.globalCompositeOperation = 'overlay';
        ctx.translate(Math.random() * 160, Math.random() * 160);
        ctx.fillStyle = grain;
        ctx.fillRect(S.x - 160, S.y - 160, S.w + 160, S.h + 160);
        ctx.restore();
      }

      const fadeIn = 1 - smooth(0, 0.85, t);
      if (fadeIn > 0) {
        ctx.fillStyle = `rgba(0,0,0,${fadeIn})`;
        ctx.fillRect(S.x, S.y, S.w, S.h);
      }
    }

    function frame(now) {
      if (isDisposed) return;
      rafId = window.requestAnimationFrame(frame);

      const W = Math.max(1, window.innerWidth);
      const H = Math.max(1, window.innerHeight);
      const t = (now - startTime) / 1000;
      const motion = reducedMotionRef.current ? 0.2 : 1;
      const S = stage;

      if (!controlsTriggered && cells.length && t >= TOTAL_INTRO + 0.15) {
        controlsTriggered = true;
        setShowControls(true);
      }

      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.beginPath();
      ctx.rect(S.x, S.y, S.w, S.h);
      ctx.clip();
      ctx.fillStyle = '#050505';
      ctx.fillRect(S.x, S.y, S.w, S.h);
      if (!cells.length) {
        ctx.restore();
        return;
      }

      mouse.sx += (mouse.x - mouse.sx) * 0.14;
      mouse.sy += (mouse.y - mouse.sy) * 0.14;
      mouse.presence += ((mouse.active ? 1 : 0) - mouse.presence) * 0.06;

      const face = settings.face || { x: 0.5, y: 0.35 };
      const settle = smooth(TOTAL_INTRO - 0.6, TOTAL_INTRO + 1.8, t);
      const fx = offsetX + face.x * cols * cellW;
      const fy = offsetY + face.y * rows * cellH;
      const zoom = 1 + motion * settle * 0.05 * (0.5 - 0.5 * Math.cos(t * 0.14));
      const driftX = Math.sin(t * 0.21) * 8 * motion * settle;
      const driftY = Math.cos(t * 0.17) * 5 * motion * settle;
      const breathe = Math.sin(t * 1.25) * motion;

      ctx.save();
      ctx.translate(fx + driftX, fy + driftY);
      ctx.scale(zoom, zoom);
      ctx.translate(-fx, -fy);

      const sphereActive = t < TOTAL_INTRO + 0.25;
      const spin = t * 2.2 * motion;
      const cosSpin = Math.cos(spin);
      const sinSpin = Math.sin(spin);
      const tilt = 0.22;
      const cosTilt = Math.cos(tilt);
      const sinTilt = Math.sin(tilt);
      const sphereCX = S.x + S.w * 0.5;
      const sphereCY = S.y + S.h * 0.48;
      const sphereEntrance = 0.78 + 0.22 * smoother(t / 1.0);
      const sphereR = Math.min(S.w, S.h) * 0.28 * sphereEntrance;

      const toWorld = (sx, sy) => [(sx - fx - driftX) / zoom + fx, (sy - fy - driftY) / zoom + fy];
      const [mx, my] = toWorld(mouse.sx, mouse.sy);
      const R = mouseRadius / zoom;
      const pres = mouse.presence;

      if (pres > 0.01) {
        const spot = ctx.createRadialGradient(mx, my, 0, mx, my, R * 1.3);
        spot.addColorStop(0, `rgba(255,255,255,${0.12 * pres})`);
        spot.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = spot;
        ctx.fillRect(mx - R * 1.3, my - R * 1.3, R * 2.6, R * 2.6);
      }

      const eyeMidX =
        offsetX + (eyes.length ? eyes.reduce((s, e) => s + e.cx, 0) / eyes.length : 0) * cellW;
      const eyeMidY = offsetY + (eyes.length ? eyes[0].cy : 0) * cellH;
      const wanderX = Math.sin(t * 0.4) * 0.4;
      const wanderY = Math.sin(t * 0.3) * 0.2;
      const targetX = wanderX + (clamp((mx - eyeMidX) / 300, -1, 1) - wanderX) * pres;
      const targetY = wanderY + (clamp((my - eyeMidY) / 300, -1, 1) - wanderY) * pres;
      gaze.x += (targetX - gaze.x) * 0.08;
      gaze.y += (targetY - gaze.y) * 0.08;
      const blink = blinkAmount(t);
      const wind = settings.wind || { x: 1, y: 0 };
      const chestX = offsetX + cols * cellW * 0.5;

      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (t - ripples[i].t > 2.5) ripples.splice(i, 1);
      }
      const rippleWorld = ripples.map((rp) => {
        const [x, y] = toWorld(rp.x, rp.y);
        return { x, y, age: t - rp.t };
      });

      ctx.font = `bold ${cellH * 1.1}px ${FONT}`;
      ctx.textBaseline = 'top';
      let lastStyle = '';
      const glowing = [];

      for (const cell of cells) {
        const m = sphereActive ? smoother((t - cell.morphStart) / CELL_TRAVEL_SECONDS) : 1;
        let ch = cell.ch;
        let color = cell.color;
        let alpha = cell.fade;

        let x = offsetX + cell.c * cellW;
        let y = offsetY + cell.r * cellH;
        let glow = 0;

        const lower = smooth(0.45, 1, cell.body) * m;
        y -= breathe * 3.2 * lower;
        x += (x - chestX) * 0.006 * breathe * lower + Math.sin(t * 0.55) * 1.6 * lower * motion;

        if (cell.hair && m > 0.01) {
          const w = cell.hair * motion * cell.sAmp * m;
          const sp = cell.sSpeed;
          const ph = cell.sPhase;
          const gust = Math.pow(0.5 + 0.5 * Math.sin(t * sp + ph - cell.r * 0.09), 2);
          const flutter = Math.sin(t * sp * 3.1 + cell.r * 0.35 + ph * 2) * 0.25;
          x += (wind.x * gust * 2.4 + flutter) * w * cellW;
          y += wind.y * gust * 2.4 * w * cellH * 0.6;
        }

        if (cell.finger !== undefined && m >= 1) {
          if (cell.crease) {
            ch = ':';
            alpha *= 0.5;
          } else {
            if (cell.core) ch = '@';
            const wave = (t * 0.7 - cell.finger * 0.18) % 2.5;
            const glint = 1 - Math.abs(wave * 1.6 - cell.along) * 4;
            glow = Math.max(glow, cell.core ? 0.25 : 0.1, glint > 0 ? glint * 0.9 : 0);
          }
        }

        if (cell.eye && m >= 1) {
          const src = grid[cell.r - Math.round(gaze.y)]?.[cell.c - Math.round(gaze.x * 2)];
          if (src && src.eye && Math.abs(cell.eye.u) < 0.85) {
            ch = src.ch;
            color = src.color;
          }
          const lidLine = -1 + 2.2 * blink;
          if (cell.eye.v < lidLine - 0.35) {
            ch = cell.eye.lid.ch;
            color = cell.eye.lid.color;
          } else if (cell.eye.v < lidLine + 0.35 && blink > 0.05) {
            ch = '-';
            color = '#2a2a2a';
          }
        }

        if (m < 1) {
          const rx = cell.sx * cosSpin + cell.sz * sinSpin;
          const rz = -cell.sx * sinSpin + cell.sz * cosSpin;
          const ry = cell.sy * cosTilt - rz * sinTilt;
          const rz2 = cell.sy * sinTilt + rz * cosTilt;
          const persp = 2.6 / (2.6 - rz2);
          const sx = sphereCX + rx * sphereR * persp;
          const sy = sphereCY - ry * sphereR * persp;
          x = sx + (x - sx) * m;
          y = sy + (y - sy) * m;

          const depthAlpha = 0.22 + 0.78 * clamp((rz2 + 1) * 0.5, 0, 1);
          if (ch === ' ') {
            ch = '.';
            alpha = depthAlpha * 0.45 * (1 - m);
          } else {
            alpha = depthAlpha * (1 - m) + cell.fade * m;
          }
          if (rz2 > 0.55 && m < 0.8) glow = Math.max(glow, (rz2 - 0.55) * 0.7 * (1 - m));
        }

        if (pres > 0.01) {
          const dx = x - mx;
          const dy = y - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1;
            const f = Math.pow(1 - d2 / (R * R), 2) * pres;
            const wave = Math.sin(d * 0.09 - t * 6);
            const push = wave * f * 4.5 * motion;
            x += (dx / d) * push;
            y += (dy / d) * push;
            glow = Math.max(0, wave) * f * 0.6;
          }
        }

        for (const rp of rippleWorld) {
          const radius = rp.age * 420;
          const rdx = x - rp.x;
          const rdy = y - rp.y;
          const rd = Math.hypot(rdx, rdy);
          const band = 1 - Math.abs(rd - radius) / 50;
          if (band > 0) {
            const k = band * band * (1 - rp.age / 2.5);
            x += (rdx / (rd || 1)) * k * 10;
            y += (rdy / (rd || 1)) * k * 10;
            glow = Math.max(glow, k);
          }
        }

        if (m >= 1 && hash(cell.c, cell.r, Math.floor(t * 4)) > 0.996) {
          glow = Math.max(glow, 0.6);
        }

        if (ch === ' ') continue;
        if (color + alpha !== lastStyle) {
          ctx.fillStyle = color;
          ctx.globalAlpha = alpha;
          lastStyle = color + alpha;
        }
        ctx.fillText(ch, x, y);
        if (glow > 0.03) glowing.push(ch, x, y, glow * cell.fade);
      }

      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < glowing.length; i += 4) {
        ctx.globalAlpha = Math.min(1, glowing[i + 3] * 0.8);
        ctx.fillText(glowing[i], glowing[i + 1], glowing[i + 2]);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      drawBloom(W, H);
      drawLens(t);
      ctx.restore();
    }

    const setMouse = (x, y) => {
      if (!mouse.active && mouse.presence < 0.05) {
        mouse.sx = x;
        mouse.sy = y;
      }
      mouse.x = x;
      mouse.y = y;
      mouse.active = true;
    };

    const handlePointerMove = (e) => setMouse(e.clientX, e.clientY);
    const handlePointerLeave = () => {
      mouse.active = false;
    };
    const handleWindowBlur = () => {
      mouse.active = false;
    };
    const handlePointerDown = (e) => {
      if (e.target.closest?.('.ascii-action-bar')) return;
      setMouse(e.clientX, e.clientY);
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        t: (performance.now() - startTime) / 1000,
      });
    };
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(build, 150);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('resize', handleResize, { passive: true });

    build();

    const img = new Image();
    img.onload = () => {
      if (isDisposed) return;
      image = img;
      startTime = performance.now();
      build();
    };
    img.src = imageSrc;

    rafId = window.requestAnimationFrame(frame);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [imageSrc, initialSettings]);

  const handleContinue = () => {
    if (hasNavigatedRef.current || isExiting) return;
    hasNavigatedRef.current = true;
    setIsExiting(true);

    const exitDelay = prefersReducedMotion ? 400 : 750;
    exitTimerRef.current = window.setTimeout(() => {
      onComplete?.();
    }, exitDelay);
  };

  return (
    <section className="ascii-stage" aria-label="Animated ASCII portrait">
      <canvas
        ref={canvasRef}
        className="ascii-canvas"
        aria-label="An animated portrait drawn with ASCII characters"
      />

      {showControls && (
        <motion.div
          className="ascii-action-bar"
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
          animate={
            isExiting
              ? { opacity: 0, y: prefersReducedMotion ? 0 : 8 }
              : { opacity: 1, y: 0 }
          }
          transition={{ duration: prefersReducedMotion ? 0.35 : 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          {hint && <p className="ascii-hint">{hint}</p>}
          <motion.button
            type="button"
            className="surprise-cta-button ascii-continue-btn"
            onClick={handleContinue}
            disabled={isExiting}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
          >
            {buttonLabel}
          </motion.button>
        </motion.div>
      )}
    </section>
  );
}
