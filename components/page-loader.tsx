'use client';

import { useEffect, useState } from 'react';
import type { Language } from '@/lib/content';
import { DimensionalKey } from './dimensional-key';
import './page-loader.css';

export function PageLoader({ sources, lang, onReady }: { sources: string[]; lang: Language; onReady: () => void }) {
  const [initialSources] = useState(() => [...new Set(sources)]);
  const [leaving, setLeaving] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const images: HTMLImageElement[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const delay = (time: number) => new Promise<void>(resolve => { timers.push(setTimeout(resolve, time)); });
    const assets = initialSources.map(src => new Promise<void>(resolve => {
      const image = new Image();
      images.push(image);
      image.onload = () => resolve();
      image.onerror = () => resolve();
      image.src = src;
      if (image.complete) resolve();
    }));
    const fonts = document.fonts
      ? Promise.allSettled([document.fonts.load('400 24px "Nikki Engry"'), document.fonts.load('400 16px "JetBrains Mono"')])
      : Promise.resolve();
    // Wait for the first screen, not lazy gallery photos further down the page.
    // A failed or stalled asset must never lock the site behind the loader.
    Promise.all([Promise.race([Promise.allSettled([...assets, fonts]), delay(8000)]), delay(450)])
      .then(() => { if (!cancelled) setLeaving(true); });
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      images.forEach(image => { image.onload = null; image.onerror = null; });
    };
  }, [initialSources]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setFinished(true), 700);
    return () => clearTimeout(timer);
  }, [leaving]);

  useEffect(() => {
    if (finished) { onReady(); return; }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [finished, onReady]);

  if (finished) return null;
  return <div className={`page-loader${leaving ? ' is-leaving' : ''}`} role="status" aria-live="polite" onTransitionEnd={event => { if (leaving && event.target === event.currentTarget) setFinished(true); }}>
    <span className="sr-only">{lang === 'ru' ? 'Загрузка сайта' : 'Loading the website'}</span>
    <span className="page-loader-stage"><DimensionalKey spinning /></span>
  </div>;
}
