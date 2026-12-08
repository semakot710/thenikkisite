'use client';

import { assetPath } from '@/lib/asset-path';
import { PANTHER_SEQUENCE } from '@/lib/panther-sequence-config';
import { createSequencePlayer } from '@/lib/panther-sequence';
import { useEffect, useRef } from 'react';

export const PANTHER_IMAGE = assetPath('/panther/video-walk-v1-enhanced/poster.webp');

/** Scroll is the only animation clock: upward scrolling retraces the same frames. */
export function PantherFigure({ onReady }: { onReady: (animated: boolean) => void }) {
  const figure = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLCanvasElement>(null);
  const shadow = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = figure.current, canvas = body.current, shadowCanvas = shadow.current;
    const cover = element?.closest<HTMLElement>('.hero-cover');
    if (!element || !canvas || !shadowCanvas || !cover) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false, posterReady = false;
    let reported: boolean | undefined;
    let player: ReturnType<typeof createSequencePlayer> = null;
    const report = (animated: boolean) => {
      if (disposed || reported === animated) return;
      reported = animated;
      onReady(animated);
    };
    const available = (ready: boolean) => {
      if (disposed) return;
      const animated = ready && !preference.matches;
      element.dataset.frameReady = String(animated);
      if (animated || posterReady) report(animated);
    };
    const draw = () => {
      if (!preference.matches) void player?.draw(Number(cover.style.getPropertyValue('--panther-progress')) || 0);
    };
    const start = () => {
      player?.dispose();
      player = null;
      available(false);
      if (preference.matches || !PANTHER_SEQUENCE) return;
      player = createSequencePlayer(canvas, shadowCanvas, PANTHER_SEQUENCE, assetPath, available);
      draw();
    };
    const poster = new Image();
    poster.onload = () => {
      posterReady = true;
      if (element.dataset.frameReady !== 'true') report(false);
    };
    poster.onerror = () => { if (!player) report(false); };
    poster.src = PANTHER_IMAGE;
    cover.addEventListener('pantherpose', draw);
    preference.addEventListener('change', start);
    start();
    return () => {
      disposed = true;
      player?.dispose();
      poster.onload = null;
      poster.onerror = null;
      cover.removeEventListener('pantherpose', draw);
      preference.removeEventListener('change', start);
    };
  }, [onReady]);

  return <div ref={figure} className="panther-figure" data-frame-ready={false}>
    <div className="panther-ground-shadow"><div className="panther-shadow-projection">
      <span className="panther-static" /><canvas ref={shadow} className="panther-canvas" />
    </div></div>
    <div className="panther-body"><span className="panther-static" /><canvas ref={body} className="panther-canvas" /></div>
  </div>;
}
