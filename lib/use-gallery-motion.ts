'use client';

import { useEffect, type RefObject } from 'react';
import { PANTHER_SEQUENCE } from './panther-sequence-config';

export function useGalleryMotion(rootRef: RefObject<HTMLDivElement | null>, contentKey: string) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const elements = Array.from(root.querySelectorAll<HTMLElement>('.reveal'));
    const show = (element: HTMLElement) => { element.dataset.reveal = 'shown'; };

    if (!('IntersectionObserver' in window) || preference.matches) {
      elements.forEach(show);
      return;
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          show(entry.target as HTMLElement);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });

    elements.forEach(element => {
      if (element.dataset.reveal === 'shown') return;
      element.dataset.reveal = 'pending';
      observer.observe(element);
    });

    // Keyboard navigation must never land on an invisible control.
    const onFocus = (event: FocusEvent) => {
      let element = (event.target as Element).closest<HTMLElement>('.reveal');
      while (element && root.contains(element)) {
        show(element);
        observer.unobserve(element);
        element = element.parentElement?.closest<HTMLElement>('.reveal') ?? null;
      }
    };
    const onPreference = () => {
      if (preference.matches) {
        elements.forEach(show);
        observer.disconnect();
      }
    };
    root.addEventListener('focusin', onFocus);
    preference.addEventListener('change', onPreference);
    return () => {
      observer.disconnect();
      root.removeEventListener('focusin', onFocus);
      preference.removeEventListener('change', onPreference);
    };
  }, [rootRef, contentKey]);

  useEffect(() => {
    const cover = rootRef.current?.querySelector<HTMLElement>('.hero-cover');
    const track = rootRef.current?.querySelector<HTMLElement>('.hero-cover-track');
    if (!cover || !track) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, lastTime = 0;
    // The exported pass records its actual travel; the traveller is 104% wide.
    const travel = PANTHER_SEQUENCE ? PANTHER_SEQUENCE.travelInFrameWidths * 1.04 : .56;
    let progress: number | null = null;
    const update = (now:number) => {
      frame = 0;
      if(preference.matches || document.hidden)return;
      if(track.dataset.pantherAnimated!=='true'){progress=null;lastTime=0;return;}
      const bounds=cover.getBoundingClientRect(),trackBounds=track.getBoundingClientRect();
      const top=parseFloat(getComputedStyle(cover).top)||0;
      const trackTop=trackBounds.top+window.scrollY;
      // Start as the hero enters view and finish at the end of its sticky track.
      // On the first screen this responds from the very first scroll gesture.
      const start=Math.max(0,trackTop-window.innerHeight);
      const end=trackTop-top+trackBounds.height-bounds.height;
      const target=Math.max(0,Math.min(1,(window.scrollY-start)/Math.max(1,end-start)));
      const outside=bounds.bottom<=0||bounds.top>=window.innerHeight;
      // Time-based easing follows the scroll in either direction without
      // momentum carrying the figure the wrong way after a reversal.
      const elapsed=lastTime?Math.max(0,(now-lastTime)/1000):1/60;
      lastTime=now;
      if(progress===null||outside)progress=target;
      else progress+=(target-progress)*(1-Math.exp(-elapsed/.12));
      if(Math.abs(progress-target)<.00001)progress=target;
      cover.style.setProperty('--panther-x',`${bounds.width*(travel/2-progress*travel)}px`);
      cover.style.setProperty('--panther-progress',String(progress));
      cover.dispatchEvent(new CustomEvent('pantherpose',{detail:{progress}}));
      if(!outside&&progress!==target)frame=requestAnimationFrame(update);
    };
    const schedule=()=>{if(!frame&&!preference.matches&&!document.hidden&&track.dataset.pantherAnimated==='true'){lastTime=0;frame=requestAnimationFrame(update);}};
    const reset=()=>{
      cancelAnimationFrame(frame);frame=0;lastTime=0;progress=null;
      const staticScene=preference.matches||track.dataset.pantherAnimated!=='true';
      track.dataset.motion=staticScene?'static':'ready';
      if(staticScene){cover.style.removeProperty('--panther-x');cover.style.removeProperty('--panther-progress');cover.dispatchEvent(new CustomEvent('pantherpose',{detail:{progress:0}}));}
      schedule();
    };
    const resizeObserver=new ResizeObserver(schedule);resizeObserver.observe(track);
    window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});
    cover.addEventListener('pantherready',reset);
    document.addEventListener('visibilitychange',reset);preference.addEventListener('change',reset);reset();
    return()=>{
      cancelAnimationFrame(frame);resizeObserver.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);
      cover.removeEventListener('pantherready',reset);document.removeEventListener('visibilitychange',reset);preference.removeEventListener('change',reset);
      cover.style.removeProperty('--panther-x');cover.style.removeProperty('--panther-progress');delete track.dataset.motion;
    };
  },[rootRef]);
}
