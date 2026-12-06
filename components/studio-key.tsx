'use client';

import { assetPath } from '@/lib/asset-path';

import { useEffect, useRef, useState } from 'react';
import { DimensionalKey } from './dimensional-key';
import './studio-key.css';

export function StudioKey({ label, hint, ready = true }: { label: string; hint: string; ready?: boolean }) {
  const [turn, setTurn] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !ready || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Demonstrate the rotation once when the key is seen, then leave it available on tap.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.75) return;
      observer.disconnect();
      timer = setTimeout(() => setTurn(value => value || 1), 200);
    }, { threshold: 0.75 });
    observer.observe(root);
    return () => { observer.disconnect(); clearTimeout(timer); };
  }, [ready]);

  return <div ref={rootRef} className="studio-key-wrap">
    <button type="button" className="studio-key-button" aria-label={label} onClick={() => setTurn(value => value + 1)}>
      <span className="studio-key-stage" aria-hidden="true">
        <span className="studio-key-lockup">
          <img className="studio-key-label" src={assetPath('/brand/nikki-studio-label.svg')} alt="" width={228} height={316} />
          <span className="studio-key-motion">
            <DimensionalKey turn={turn} />
          </span>
        </span>
      </span>
      <span className="studio-key-hint" aria-hidden="true">{hint}</span>
    </button>
  </div>;
}
