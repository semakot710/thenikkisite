'use client';

import { useEffect, useMemo, type KeyboardEvent } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowUpRight } from 'lucide-react';
import type { Language, Work } from '@/lib/content';
import './hero-carousel.css';

export function HeroCarousel({ works, lang, onSelect }: { works: Work[]; lang: Language; onSelect: (work: Work) => void }) {
  // Retain the opening composition: sleeve, tiger, back piece.
  const featured = useMemo(() => works.length > 1 ? [works[1], works[0], ...works.slice(2)] : works, [works]);
  const [viewportRef, api] = useEmblaCarousel({
    loop: true,
    align: 'center',
    containScroll: false,
    startIndex: Math.min(1, works.length - 1),
    duration: 26,
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
  });
  const ru = lang === 'ru';

  useEffect(() => {
    if (!api) return;
    const slides = api.slideNodes();
    const cards = slides.map(slide => slide.querySelector<HTMLButtonElement>('.hero-photo')!);
    const viewport = api.rootNode();
    const resize = () => {
      const box = viewport.getBoundingClientRect();
      const center = box.left + box.width / 2;
      const weight = window.innerWidth <= 640 ? 1.4 : 1.32;
      const sideScale = 1 / weight;
      // Measure slide positions after Embla's loop transforms, including wraparound.
      slides.forEach((slide, index) => {
        const bounds = slide.getBoundingClientRect();
        const distance = Math.min(1, Math.abs(bounds.left + bounds.width / 2 - center) / bounds.width);
        cards[index].style.transform = `scale(${1 - distance * (1 - sideScale)})`;
      });
    };
    resize();
    api.on('scroll', resize).on('reInit', resize).on('settle', resize);
    return () => { api.off('scroll', resize).off('reInit', resize).off('settle', resize); };
  }, [api]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!api || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      if (event.key === 'ArrowLeft') api.scrollPrev();
      else api.scrollNext();
    }
  }

  return <div className="hero-artwork hero-reel" role="region" aria-roledescription={ru ? 'карусель' : 'carousel'} aria-label={ru ? 'Избранные работы' : 'Featured works'} onKeyDown={onKeyDown}>
    <div className="hero-reel-viewport" ref={viewportRef} tabIndex={0} aria-label={ru ? 'Листать работы влево и вправо' : 'Browse works left and right'}>
      <div className="hero-reel-track">
        {featured.map((work, index) => {
          const title = ru ? work.titleRu : work.titleEn;
          return <div className="hero-reel-slide" key={work.id} role="group" aria-roledescription={ru ? 'слайд' : 'slide'} aria-label={`${index + 1} ${ru ? 'из' : 'of'} ${featured.length}`}>
            <button type="button" className="hero-photo" onClick={() => onSelect(work)} aria-label={`${ru ? 'Смотреть работу' : 'View work'}: ${title}`}>
              <img src={work.src} alt={title} draggable={false} loading={index < 3 ? 'eager' : 'lazy'} fetchPriority={index === 1 ? 'high' : 'auto'} style={{ objectPosition: work.position || '50% 50%', filter: work.id === 'tiger' ? 'url(#nikki-photo-vivid)' : undefined }} />
              <span className="photo-corner">{String(index + 1).padStart(2, '0')}</span>
              <ArrowUpRight className="photo-arrow" size={23} />
            </button>
          </div>;
        })}
      </div>
    </div>
    <span className="vertical-label left">THE NIKKI — TATTOO GALLERY</span><span className="vertical-label right">BLACK INK. YOUR STORY.</span>
  </div>;
}
