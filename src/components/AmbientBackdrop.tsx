import { useEffect, useRef } from "react";

interface AmbientBackdropProps {
  palette: [[number, number, number], [number, number, number], [number, number, number]];
  isPlaying: boolean;
}

export function AmbientBackdrop({ palette, isPlaying }: AmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef(palette);
  const playingRef = useRef(isPlaying);

  paletteRef.current = palette;
  playingRef.current = isPlaying;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      if (!document.hidden) {
        const t = now * (playingRef.current ? 0.00028 : 0.00014);
        const [c1, c2, c3] = paletteRef.current;

        ctx.fillStyle = "#070913";
        ctx.fillRect(0, 0, width, height);

        const orbs = [
          {
            x: width * (0.28 + Math.sin(t) * 0.14),
            y: height * (0.3 + Math.cos(t * 0.8) * 0.1),
            r: Math.max(width, height) * 0.56,
            c: c1,
            a: playingRef.current ? 0.24 : 0.15
          },
          {
            x: width * (0.74 + Math.cos(t * 0.9) * 0.12),
            y: height * (0.64 + Math.sin(t * 0.7) * 0.12),
            r: Math.max(width, height) * 0.52,
            c: c2,
            a: playingRef.current ? 0.2 : 0.12
          },
          {
            x: width * (0.5 + Math.sin(t * 0.55 + 2) * 0.18),
            y: height * (0.52 + Math.cos(t * 0.65 + 1) * 0.14),
            r: Math.max(width, height) * 0.44,
            c: c3,
            a: playingRef.current ? 0.16 : 0.1
          }
        ];

        ctx.globalCompositeOperation = "screen";
        for (const o of orbs) {
          const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
          grad.addColorStop(0, `rgba(${o.c[0]}, ${o.c[1]}, ${o.c[2]}, ${o.a})`);
          grad.addColorStop(1, "rgba(7, 9, 19, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
        }
        ctx.globalCompositeOperation = "source-over";
      }
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="ambient-canvas" aria-hidden="true" />;
}
