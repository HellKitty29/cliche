import React, { useEffect, useRef } from 'react';
import { drawWaterScene } from '../hardware/water-scene.js';
import './ArduinoWater.css';

export default function ArduinoWater() {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext('2d', { alpha: false });
    if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const started = performance.now();
    let frame = 0, last = -Infinity;
    const render = now => {
      if (now - last >= 33) {
        drawWaterScene(ctx, reduced.matches ? 0 : (now - started) / 1000);
        last = now;
      }
      if (!reduced.matches) frame = requestAnimationFrame(render);
    };
    const restart = () => { cancelAnimationFrame(frame); last = -Infinity; render(performance.now()); };
    render(started);
    reduced.addEventListener('change', restart);
    return () => { cancelAnimationFrame(frame); reduced.removeEventListener('change', restart); };
  }, []);
  return <canvas className="arduino-water-canvas" ref={ref} width="320" height="240" aria-label="长江刀鱼在蓝绿色水域中游动，两侧水草轻摆，气泡上升，底部散落石头" role="img"/>;
}
