import { useEffect, useRef } from 'react';
import { useSettings } from '@/state/settings';

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
  tw: number;
  phase: number;
  drift: number;
}

function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
}

/** 深空星野背景：Canvas 绘制，窗口隐藏时暂停，尊重“减少动效”设置。 */
export function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useSettings((state) => state.reducedMotion);
  const theme = useSettings((state) => state.theme);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars: Star[] = [];
    let raf = 0;
    let last = performance.now();

    const build = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const random = makeRandom(20261202);
      const count = Math.min(320, Math.max(90, Math.floor((width * height) / 9000)));
      stars = Array.from({ length: count }, () => ({
        x: random() * width,
        y: random() * height,
        r: 0.4 + random() * 1.3,
        a: 0.18 + random() * 0.55,
        tw: 0.4 + random() * 1.6,
        phase: random() * Math.PI * 2,
        drift: 0.004 + random() * 0.02,
      }));
    };

    const draw = (time: number) => {
      const dt = Math.min(64, time - last);
      last = time;
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        const alpha = reducedMotion ? star.a : star.a * (0.55 + 0.45 * Math.sin(star.phase + time * 0.0006 * star.tw));
        if (!reducedMotion) {
          star.y += star.drift * dt * 0.06;
          if (star.y > height + 2) star.y = -2;
        }
        ctx.beginPath();
        ctx.fillStyle = theme === 'light'
          ? `rgba(15, 23, 42, ${(alpha * 0.42).toFixed(3)})`
          : `rgba(190, 235, 255, ${alpha.toFixed(3)})`;
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
        if (star.r > 1.2) {
          ctx.beginPath();
          ctx.fillStyle = theme === 'light'
            ? `rgba(14, 116, 144, ${(alpha * 0.12).toFixed(3)})`
            : `rgba(120, 220, 255, ${(alpha * 0.25).toFixed(3)})`;
          ctx.arc(star.x, star.y, star.r * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!reducedMotion) raf = requestAnimationFrame(draw);
    };

    const onResize = () => {
      build();
      ctx.clearRect(0, 0, width, height);
      draw(performance.now());
    };

    build();
    draw(performance.now());
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    };
  }, [reducedMotion, theme]);

  return <canvas ref={canvasRef} className="starfield" aria-hidden />;
}
