// Fireworks drawn on a canvas. The loop only runs while something is in the air.

const COLOURS = ["#ffdf9e", "#d3a862", "#f8f3e8", "#93cfa2", "#ea7f62"];
const GRAVITY = 90;

type Rocket = { x: number; from: number; to: number; age: number; life: number };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; colour: string };

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function createShow(canvas: HTMLCanvasElement, onIdle?: () => void) {
  const ctx = canvas.getContext("2d");
  let rockets: Rocket[] = [];
  let sparks: Spark[] = [];
  let frame = 0;
  let last = 0;
  let width = 0;
  let height = 0;

  function fit() {
    const scale = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx?.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function burst(x: number, y: number) {
    const colour = COLOURS[Math.floor(Math.random() * COLOURS.length)];
    const second = COLOURS[Math.floor(Math.random() * COLOURS.length)];
    const reach = Math.min(230, 130 + width * 0.09);
    for (let i = 0; i < 64; i++) {
      const inner = i % 3 === 0;
      const angle = (i / 64) * Math.PI * 2 + Math.random() * 0.12;
      const speed = reach * (inner ? 0.5 : 1) * (0.86 + Math.random() * 0.28);
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: 1.1 + Math.random() * 0.7,
        colour: inner ? second : colour,
      });
    }
  }

  function draw(now: number) {
    if (!ctx) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = "round";

    rockets = rockets.filter((r) => {
      r.age += dt;
      const t = Math.min(r.age / r.life, 1);
      const y = r.from + (r.to - r.from) * (1 - (1 - t) ** 2);
      if (t === 1) {
        burst(r.x, r.to);
        return false;
      }
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = "#ffdf9e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x, y);
      ctx.lineTo(r.x, y + 16 * (1 - t) + 3);
      ctx.stroke();
      return true;
    });

    const drag = Math.exp(-2.1 * dt);
    sparks = sparks.filter((s) => {
      s.age += dt;
      if (s.age >= s.life) return false;
      s.vx *= drag;
      s.vy = s.vy * drag + GRAVITY * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      ctx.globalAlpha = 1 - (s.age / s.life) ** 2;
      ctx.strokeStyle = s.colour;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.07, s.y - s.vy * 0.07);
      ctx.stroke();
      return true;
    });

    if (rockets.length + sparks.length > 0) frame = requestAnimationFrame(draw);
    else {
      frame = 0;
      ctx.clearRect(0, 0, width, height);
      onIdle?.();
    }
  }

  return {
    launch(x: number, y: number) {
      if (rockets.length > 7) return;
      if (!frame) {
        fit();
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
      const from = Math.min(height, y + 320);
      rockets.push({ x, from, to: y, age: 0, life: 0.45 + (from - y) / 900 });
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      rockets = [];
      sparks = [];
    },
  };
}

/** A few seconds of fireworks over the whole window, for a saved booking or a finished round. */
export function celebrate() {
  if (calm()) return;
  const canvas = document.createElement("canvas");
  canvas.className = "celebration";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  let left = 6;
  const show = createShow(canvas, () => {
    if (left === 0) canvas.remove();
  });
  for (let i = 0; i < 6; i++)
    setTimeout(() => {
      left--;
      show.launch(innerWidth * (0.15 + Math.random() * 0.7), innerHeight * (0.12 + Math.random() * 0.33));
    }, i * 260);
}
