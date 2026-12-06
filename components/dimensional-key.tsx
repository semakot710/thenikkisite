'use client';

import { assetPath } from '@/lib/asset-path';

import { useEffect, useRef, useState } from 'react';
import { drawDimensionalKey } from '@/lib/draw-dimensional-key';
import './dimensional-key.css';

export function DimensionalKey({ turn = 0, spinning = false }: { turn?: number; spinning?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let elapsed = 0;
    let lastTime = 0;
    let angle = 0;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let finished = !spinning && !turn;

    const draw = () => drawDimensionalKey(context, angle, width, height, ratio);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      ratio = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      draw();
      if (width && height) setReady(true);
    };
    const animate = (time: number) => {
      if (lastTime) elapsed += Math.min(time - lastTime, 50);
      lastTime = time;
      if (spinning) {
        angle = (elapsed % 1700) / 1700 * Math.PI * 2;
      } else {
        const progress = Math.min(elapsed / 2200, 1);
        // Ease in and out while the solid key turns around its vertical axis.
        angle = -(0.5 - Math.cos(progress * Math.PI) / 2) * Math.PI * 2;
        finished = progress === 1;
      }
      draw();
      frame = finished ? 0 : requestAnimationFrame(animate);
    };
    const updateMotion = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      if (reducedMotion.matches) {
        angle = 0;
        draw();
      } else if (!document.hidden && !finished) {
        frame = requestAnimationFrame(animate);
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    reducedMotion.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateMotion);
    updateMotion();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reducedMotion.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateMotion);
    };
  }, [turn, spinning]);

  return <span className={`dimensional-key${ready ? ' is-ready' : ''}`} aria-hidden="true">
    <img className="dimensional-key-fallback" src={assetPath('/brand/nikki-studio-key.svg')} alt="" width={93} height={316} />
    <canvas ref={canvasRef} className="dimensional-key-canvas" />
  </span>;
}
