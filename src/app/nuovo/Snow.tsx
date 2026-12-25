"use client";

import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; r: number; speed: number; sway: number; phase: number; alpha: number; star: boolean; spin: number };

/**
 * La neve sul palco delle feste. Si ferma quando il palco non è in vista o la pagina è in secondo piano (batteria del telefono);
 * con «riduci movimento» i fiocchi ci sono ma stanno fermi. Solo decorazione: sta dietro alle scritte e non prende i tocchi.
 */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let flakes: Flake[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let visible = true;

    const flake = (anywhere: boolean): Flake => {
      const depth = Math.random() ** 2; // tanti lontani e piccoli, pochi vicini e grandi
      const r = 0.9 + depth * 3.4;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -10,
        r,
        speed: 14 + depth * 40 + Math.random() * 8,
        sway: 6 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + depth * 0.5,
        star: r > 3.2,
        spin: (Math.random() - 0.5) * 0.8,
      };
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        const x = f.x + Math.sin(time * 0.6 + f.phase) * f.sway;
        ctx.globalAlpha = f.alpha;
        if (f.star) {
          // I più vicini sono fiocchi a sei punte.
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = time * f.spin + f.phase + (i * Math.PI) / 3;
            const [c, s] = [Math.cos(a), Math.sin(a)];
            const long = f.r * 2;
            ctx.moveTo(x, f.y);
            ctx.lineTo(x + c * long, f.y + s * long);
            for (const side of [-0.6, 0.6]) {
              ctx.moveTo(x + c * long * 0.58, f.y + s * long * 0.58);
              ctx.lineTo(x + c * long * 0.58 + Math.cos(a + side) * long * 0.36, f.y + s * long * 0.58 + Math.sin(a + side) * long * 0.36);
            }
          }
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const step = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      for (let i = 0; i < flakes.length; i++) {
        flakes[i].y += flakes[i].speed * dt;
        if (flakes[i].y > height + 10) flakes[i] = flake(false);
      }
      draw(now / 1000);
      play();
    };
    const play = () => {
      if (!frame && visible && !document.hidden && !still.matches) frame = requestAnimationFrame(step);
    };
    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    };
    const refresh = () => {
      pause();
      if (still.matches) draw(0);
      play();
    };

    const resize = new ResizeObserver(([entry]) => {
      const box = entry.contentRect;
      if (!box.width || !box.height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const first = width === 0;
      const grow = first ? 1 : box.width / width;
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";
      const count = Math.round(Math.min(150, Math.max(50, (width * height) / 3600)));
      flakes = first ? [] : flakes.slice(0, count).map((f) => ({ ...f, x: f.x * grow }));
      while (flakes.length < count) flakes.push(flake(true));
      draw(performance.now() / 1000);
      play();
    });
    resize.observe(canvas);
    const inView = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
      else pause();
    });
    inView.observe(canvas);
    document.addEventListener("visibilitychange", refresh);
    still.addEventListener("change", refresh);
    return () => {
      pause();
      resize.disconnect();
      inView.disconnect();
      document.removeEventListener("visibilitychange", refresh);
      still.removeEventListener("change", refresh);
    };
  }, []);
  return <canvas ref={ref} className="lgn-snow" aria-hidden data-snow />;
}
