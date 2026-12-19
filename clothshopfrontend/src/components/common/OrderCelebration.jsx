import { useEffect, useRef } from "react";

const COLORS = ["#ff4d4f", "#ffa940", "#fadb14", "#52c41a", "#13c2c2", "#4f46e5", "#eb2f96", "#ffffff"];
const DURATION = 5200;

// Paper-confetti burst fired from both bottom corners, followed by a light paper drizzle.
// Purely decorative: pointer-events are off and it respects prefers-reduced-motion.
export default function OrderCelebration() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = globalThis.devicePixelRatio || 1;
      width = globalThis.innerWidth;
      height = globalThis.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    globalThis.addEventListener("resize", resize);

    const rand = (min, max) => min + Math.random() * (max - min);
    const paper = (x, y, vx, vy) => ({
      x, y, vx, vy,
      w: rand(7, 13), h: rand(4, 8),
      rotation: rand(0, Math.PI * 2), spin: rand(-0.25, 0.25),
      tilt: rand(0, Math.PI * 2), tiltSpeed: rand(0.05, 0.18),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
    const particles = [];
    const cannon = (x, direction) => {
      for (let i = 0; i < 110; i++) {
        const angle = (-Math.PI / 2) + direction * rand(0.15, 0.75);
        const speed = rand(13, 25);
        particles.push(paper(x, height + 10, Math.cos(angle) * speed, Math.sin(angle) * speed));
      }
    };
    cannon(0, 1);
    cannon(width, -1);
    globalThis.setTimeout(() => { cannon(0, 1); cannon(width, -1); }, 450);

    const start = performance.now();
    let frame = 0;
    let raf = 0;
    const tick = (now) => {
      const elapsed = now - start;
      frame += 1;
      if (elapsed < 1800 && frame % 3 === 0) particles.push(paper(rand(0, width), -12, rand(-1.5, 1.5), rand(1.5, 3.5)));
      ctx.clearRect(0, 0, width, height);
      const fade = elapsed > DURATION - 900 ? Math.max(0, (DURATION - elapsed) / 900) : 1;
      for (const p of particles) {
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.32;
        p.x += p.vx + Math.sin(p.tilt) * 0.8;
        p.y += p.vy;
        p.rotation += p.spin;
        p.tilt += p.tiltSpeed;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (elapsed < DURATION) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, width, height);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      globalThis.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", pointerEvents: "none", zIndex: 2000 }} />;
}
