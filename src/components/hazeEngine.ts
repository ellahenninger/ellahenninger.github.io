/** Draws a layer of smog over a photo and lets the visitor wipe it away. */

export interface Haze {
  /** Wipe everything in one sweep */
  clear: () => void;
  reset: () => void;
  destroy: () => void;
}

interface Options {
  /** Called with the cleared share, from 0 to 1 */
  onProgress: (cleared: number) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

const GRID = 16;
/** Once this much is wiped, the rest blows away by itself */
const ENOUGH = 0.6;
const SMOG = '186, 176, 160';

export function createHaze(canvas: HTMLCanvasElement, photo: HTMLImageElement, { onProgress }: Options): Haze {
  const ctx = canvas.getContext('2d')!;
  // The grey, hazy version of the photo. Wiping cuts holes into it, and the colour photo shows through.
  const cover = document.createElement('canvas');
  const coverCtx = cover.getContext('2d')!;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let wiped = new Set<number>();
  let particles: Particle[] = [];
  let pointer: { x: number; y: number } | null = null;
  let done = false;
  let visible = true;
  let frame = 0;
  let sweep: { points: [number, number][]; start: number; duration: number } | null = null;
  let hintTimer = 0;

  function paintCover() {
    // Same crop as "object-fit: cover; object-position: 50% 30%"
    const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
    const w = photo.naturalWidth * scale;
    const h = photo.naturalHeight * scale;
    coverCtx.globalCompositeOperation = 'source-over';
    coverCtx.clearRect(0, 0, width, height);
    coverCtx.drawImage(photo, (width - w) / 2, (height - h) * 0.3, w, h);
    coverCtx.globalCompositeOperation = 'saturation';
    coverCtx.fillStyle = '#808080';
    coverCtx.fillRect(0, 0, width, height);
    coverCtx.globalCompositeOperation = 'source-over';
    const smog = coverCtx.createLinearGradient(0, 0, 0, height);
    smog.addColorStop(0, `rgba(${SMOG}, 0.66)`);
    smog.addColorStop(0.5, `rgba(${SMOG}, 0.46)`);
    smog.addColorStop(1, `rgba(${SMOG}, 0.7)`);
    coverCtx.fillStyle = smog;
    coverCtx.fillRect(0, 0, width, height);
  }

  function addParticles() {
    particles = Array.from({ length: Math.round((width * height) / 1500) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0,
      vy: 0,
      size: 0.6 + Math.random() ** 3 * 2.6,
      alpha: 0.25 + Math.random() * 0.45,
    }));
  }

  function wipe(x: number, y: number) {
    const radius = Math.max(38, width * 0.13);
    const from = pointer ?? { x, y };
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (radius / 4)));
    coverCtx.globalCompositeOperation = 'destination-out';
    for (let i = 1; i <= steps; i++) {
      const px = from.x + ((x - from.x) * i) / steps;
      const py = from.y + ((y - from.y) * i) / steps;
      const brush = coverCtx.createRadialGradient(px, py, 0, px, py, radius);
      brush.addColorStop(0, 'rgba(0, 0, 0, 0.75)');
      brush.addColorStop(0.55, 'rgba(0, 0, 0, 0.45)');
      brush.addColorStop(1, 'rgba(0, 0, 0, 0)');
      coverCtx.fillStyle = brush;
      coverCtx.fillRect(px - radius, py - radius, radius * 2, radius * 2);

      for (let cell = 0; cell < GRID * GRID; cell++) {
        const cx = (((cell % GRID) + 0.5) * width) / GRID;
        const cy = ((Math.floor(cell / GRID) + 0.5) * height) / GRID;
        if (Math.hypot(cx - px, cy - py) < radius * 0.75) wiped.add(cell);
      }
      // Dust is blown aside; what sits right under the hand is gone
      particles = particles.filter(p => {
        const dx = p.x - px;
        const dy = p.y - py;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance < radius * 0.5) return false;
        if (distance < radius * 1.6) {
          p.vx += (dx / distance) * 0.5;
          p.vy += (dy / distance) * 0.5;
        }
        return true;
      });
    }
    pointer = { x, y };
    const cleared = wiped.size / (GRID * GRID);
    if (cleared >= ENOUGH) finish();
    else onProgress(cleared / ENOUGH);
  }

  function finish() {
    if (done) return;
    done = true;
    sweep = null;
    onProgress(1);
  }

  function draw(time: number) {
    frame = 0;
    if (sweep) {
      const { points, start, duration } = sweep;
      const position = Math.min(1, Math.max(0, (time - start) / duration)) * (points.length - 1);
      const index = Math.min(points.length - 2, Math.floor(position));
      const part = position - index;
      const [ax, ay] = points[index];
      const [bx, by] = points[index + 1];
      if (time >= start) wipe((ax + (bx - ax) * part) * width, (ay + (by - ay) * part) * height);
      if (time >= start + duration) {
        sweep = null;
        pointer = null;
      }
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(cover, 0, 0, width, height);
    // Slow clouds, only where haze is left
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 5; i++) {
      const x = (0.5 + 0.6 * Math.sin(time / 9000 + i * 1.9)) * width;
      const y = (0.5 + 0.5 * Math.cos(time / 11000 + i * 2.7)) * height;
      const radius = width * (0.3 + 0.05 * i);
      const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius);
      cloud.addColorStop(0, `rgba(${SMOG}, 0.38)`);
      cloud.addColorStop(1, `rgba(${SMOG}, 0)`);
      ctx.fillStyle = cloud;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const p of particles) {
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.x = (p.x + p.vx + 0.12 + width) % width;
      p.y = (p.y + p.vy + Math.sin(time / 1800 + p.size * 9) * 0.1 + height) % height;
      ctx.fillStyle = `rgba(74, 66, 56, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // With reduced motion, only redraw after the visitor does something
    if (!calm) run();
  }

  function run() {
    if (!frame && visible && !done) frame = requestAnimationFrame(draw);
  }

  function start() {
    done = false;
    pointer = null;
    sweep = null;
    wiped = new Set();
    paintCover();
    addParticles();
    onProgress(0);
    run();
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!box.width || (w === width && h === height)) return;
    width = w;
    height = h;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    for (const [target, context] of [[canvas, ctx], [cover, coverCtx]] as const) {
      target.width = Math.round(width * ratio);
      target.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    if (!done) start();
  }

  function onPointer(event: PointerEvent) {
    if (done) return;
    window.clearTimeout(hintTimer);
    sweep = null;
    const box = canvas.getBoundingClientRect();
    if (event.type === 'pointerdown' || event.type === 'pointerenter') pointer = null;
    wipe(event.clientX - box.left, event.clientY - box.top);
    run();
  }

  function onLeave() {
    pointer = null;
  }

  const sizeObserver = new ResizeObserver(resize);
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });

  sizeObserver.observe(canvas);
  viewObserver.observe(canvas);
  canvas.addEventListener('pointerenter', onPointer);
  canvas.addEventListener('pointerdown', onPointer);
  canvas.addEventListener('pointermove', onPointer);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointercancel', onLeave);

  // One gentle stroke shows that the haze can be wiped off
  if (!calm) {
    hintTimer = window.setTimeout(() => {
      if (done || wiped.size) return;
      sweep = {
        points: [[0.1, 0.5], [0.35, 0.36], [0.6, 0.4], [0.86, 0.26]],
        start: performance.now(),
        duration: 1100,
      };
      run();
    }, 1300);
  }

  return {
    clear() {
      window.clearTimeout(hintTimer);
      if (calm) {
        finish();
        return;
      }
      pointer = null;
      sweep = {
        points: [[0, 0.1], [1, 0.2], [0, 0.42], [1, 0.58], [0, 0.78], [1, 0.95]],
        start: performance.now(),
        duration: 1500,
      };
      run();
    },
    reset: start,
    destroy() {
      window.clearTimeout(hintTimer);
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      canvas.removeEventListener('pointerenter', onPointer);
      canvas.removeEventListener('pointerdown', onPointer);
      canvas.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
    },
  };
}
