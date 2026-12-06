'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import AutoScroll from 'embla-carousel-auto-scroll';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Language, Work } from '@/lib/content';
import './work-carousel.css';

export function WorkCarousel({ works, lang, onSelect, suspended = false }: {
  works: Work[];
  lang: Language;
  onSelect: (work: Work) => void;
  suspended?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pauseForInteraction = useRef(() => {});
  const [autoScrollPlugin] = useState(() => AutoScroll({ speed: 0.18, direction: 'forward', playOnInit: false, stopOnInteraction: true, stopOnFocusIn: false, stopOnMouseEnter: false }));
  const [viewportRef, api] = useEmblaCarousel({
    loop: true,
    align: 'start',
    containScroll: 'trimSnaps',
    slidesToScroll: 'auto',
    dragFree: true,
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
  }, [autoScrollPlugin]);
  const [navigation, setNavigation] = useState({ previous: false, next: false });
  const ru = lang === 'ru';
  const format = (number: number) => String(number).padStart(2, '0');

  useEffect(() => {
    if (!api) return;
    const update = () => {
      setNavigation({
        previous: api.canScrollPrev(),
        next: api.canScrollNext(),
      });
    };
    update();
    api.on('select', update).on('reInit', update);
    return () => {
      api.off('select', update).off('reInit', update);
    };
  }, [api]);

  useEffect(() => {
    const root = rootRef.current;
    if (!api || !root) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false, dragging = false, resumeAt = 0;
    let resumeTimer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      clearTimeout(resumeTimer);
      const autoScroll = api.plugins().autoScroll;
      if (!autoScroll) return;
      const canMove = api.canScrollPrev() || api.canScrollNext();
      if (suspended || preference.matches || document.hidden || !inView || dragging || !canMove) {
        autoScroll.stop();
        return;
      }
      const remaining = resumeAt - Date.now();
      if (remaining > 0) {
        autoScroll.stop();
        resumeTimer = setTimeout(sync, remaining);
      } else autoScroll.play(0);
    };
    // A new gesture or arrow click restarts the one-second idle countdown.
    pauseForInteraction.current = () => { resumeAt = Date.now() + 1000; sync(); };
    const onDragStart = () => { dragging = true; sync(); };
    const onDragEnd = () => { dragging = false; pauseForInteraction.current(); };
    const observer = new IntersectionObserver(([entry]) => { inView = entry.intersectionRatio >= 0.1; sync(); }, { threshold: [0, 0.1] });
    observer.observe(root);
    document.addEventListener('visibilitychange', sync);
    preference.addEventListener('change', sync);
    api.on('pointerDown', onDragStart).on('pointerUp', onDragEnd).on('reInit', sync);
    sync();
    return () => {
      observer.disconnect();
      clearTimeout(resumeTimer);
      pauseForInteraction.current = () => {};
      document.removeEventListener('visibilitychange', sync);
      preference.removeEventListener('change', sync);
      api.off('pointerDown', onDragStart).off('pointerUp', onDragEnd).off('reInit', sync);
      api.plugins().autoScroll?.stop();
    };
  }, [api, suspended]);

  useEffect(() => {
    if (!api || suspended) return;
    const viewport = api.rootNode();
    const onWheel = (event: WheelEvent) => {
      // A horizontal two-finger trackpad gesture needs no click or pointer drag.
      // Leave vertical page scrolling and pinch-to-zoom to the browser.
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const horizontal = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (!horizontal || (!event.shiftKey && Math.abs(horizontal) <= Math.abs(event.deltaY))) return;
      if (!api.canScrollPrev() && !api.canScrollNext()) return;
      event.preventDefault();
      pauseForInteraction.current();

      const engine = api.internalEngine();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientWidth : 1;
      const distance = engine.axis.direction(-horizontal * unit);
      const current = engine.location.get();
      const next = engine.options.loop ? current + distance : engine.limit.constrain(current + distance);
      // Follow the trackpad's pixel deltas, including its native momentum.
      engine.animation.stop();
      engine.target.set(current);
      engine.scrollBody.useDuration(0);
      engine.scrollTo.distance(next - current, false);
      engine.scrollBody.useBaseDuration();
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [api, suspended]);

  function navigate(direction: 'previous' | 'next' | 'first' | 'last') {
    if (!api) return;
    pauseForInteraction.current();
    if (direction === 'previous') api.scrollPrev();
    else if (direction === 'next') api.scrollNext();
    else api.scrollTo(direction === 'first' ? 0 : api.scrollSnapList().length - 1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Photo buttons retain their usual keyboard activation and focus behaviour.
    if (!api || (event.target as HTMLElement).closest('.work-card')) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigate('previous');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigate('next');
    } else if (event.key === 'Home') {
      event.preventDefault();
      navigate('first');
    } else if (event.key === 'End') {
      event.preventDefault();
      navigate('last');
    }
  }

  return <div ref={rootRef} className="works-carousel" role="region" aria-roledescription={ru ? 'карусель' : 'carousel'} aria-label={ru ? 'Галерея работ' : 'Tattoo gallery'} onKeyDown={onKeyDown}>
    <div className="works-stage">
    <div className="works-viewport" ref={viewportRef} tabIndex={0} aria-label={ru ? 'Листать работы свайпом, двумя пальцами по трекпаду или стрелками' : 'Browse works by swiping, using two fingers on a trackpad, or the arrow keys'}>
      <div className="works-track">
        {works.map((work, index) => {
          const title = ru ? work.titleRu : work.titleEn;
          return <div className="work-slide" key={work.id} role="group" aria-roledescription={ru ? 'слайд' : 'slide'} aria-label={`${index + 1} ${ru ? 'из' : 'of'} ${works.length}`}>
            <button type="button" className="work-card" onClick={() => onSelect(work)} aria-label={`${ru ? 'Смотреть работу' : 'View work'}: ${title}`}>
              <div className="work-image">
                <img loading="lazy" src={work.src} alt={title} draggable={false} style={{ objectPosition: work.position || '50% 50%' }} />
                <span className="work-view"><ArrowUpRight size={22} /></span>
              </div>
              <div className="work-caption"><span>{title}</span><span>{format(index + 1)}</span></div>
            </button>
          </div>;
        })}
      </div>
    </div>
      <button type="button" className="works-arrow works-arrow-previous" onClick={() => navigate('previous')} disabled={!navigation.previous} aria-label={ru ? 'Предыдущие работы' : 'Previous works'}><ChevronLeft size={22} aria-hidden="true" /></button>
      <button type="button" className="works-arrow works-arrow-next" onClick={() => navigate('next')} disabled={!navigation.next} aria-label={ru ? 'Следующие работы' : 'Next works'}><ChevronRight size={22} aria-hidden="true" /></button>
    </div>
  </div>;
}
