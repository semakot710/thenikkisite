'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import './panther-scene.css';
import { BrandKey } from './brand-key';

import { PantherFigure } from './panther-figure';

export function PantherScene({ brand, children }: { brand: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState({ready:false,animated:false});

  const finishLoading = useCallback((animated:boolean) => setStatus({ready:true,animated}), []);
  useEffect(()=>{
    // Notify the scroll controller only after the availability attributes are
    // committed. Asset loading/context restoration need not wait for a scroll.
    track.current?.querySelector('.hero-cover')?.dispatchEvent(new Event('pantherready'));
  },[status]);

  return <div ref={track} className="hero-cover-track" data-panther-ready={status.ready} data-panther-animated={status.animated}>
    <div className="hero-cover hero-cover-panther">
      <div className="panther-stage">
        <BrandKey className="panther-emblem" />
        <div className="panther-traveller" aria-hidden="true">
          <PantherFigure onReady={finishLoading} />
        </div>
        <div className="panther-wordmark-frame">
          <h1 aria-label={brand}>
            {brand.trim().toUpperCase() === 'THE NIKKI'
              ? <span className="hero-title-logo" aria-hidden="true" />
              : <span className="hero-title-text">{brand}</span>}
          </h1>
        </div>
      </div>
      {children}
    </div>
  </div>;
}
