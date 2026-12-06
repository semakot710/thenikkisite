'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import './zoomable-photo.css';

const SCALE = 2.5;
type Point = { x: number; y: number };

export function ZoomablePhoto({ src, alt, tone, lang }: { src: string; alt: string; tone: string; lang: 'ru' | 'en' }) {
  const viewport = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const drag = useRef<{ pointerId: number; start: Point; pan: Point } | null>(null);
  const dragged = useRef(false);
  const [zoomed, setZoomed] = useState(false);
  const [panning, setPanning] = useState(false);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const label = lang === 'ru' ? (zoomed ? 'Уменьшить фото' : 'Увеличить фото') : (zoomed ? 'Zoom out' : 'Zoom in');

  function constrain(point: Point): Point {
    const box = viewport.current, photo = image.current;
    if (!box || !photo?.naturalWidth) return { x: 0, y: 0 };
    const fit = Math.min(photo.clientWidth / photo.naturalWidth, photo.clientHeight / photo.naturalHeight);
    const limitX = Math.max(0, (photo.naturalWidth * fit * SCALE - box.clientWidth) / 2);
    const limitY = Math.max(0, (photo.naturalHeight * fit * SCALE - box.clientHeight) / 2);
    return { x: Math.max(-limitX, Math.min(limitX, point.x)), y: Math.max(-limitY, Math.min(limitY, point.y)) };
  }

  useEffect(() => {
    if (!zoomed || !viewport.current) return;
    const observer = new ResizeObserver(() => setPan(current => constrain(current)));
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [zoomed]);

  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setPanning(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return <div ref={viewport} className={`lightbox-image lightbox-zoom tone-${tone}${zoomed ? ' is-zoomed' : ''}${panning ? ' is-panning' : ''}`}>
    <img ref={image} src={src} alt={alt} draggable={false} style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomed ? SCALE : 1})`, filter: tone === 'original' && src.endsWith('/works/work-03.jpg') ? 'url(#nikki-photo-vivid)' : undefined }} />
    <button type="button" className="lightbox-zoom-trigger" aria-label={label} aria-pressed={zoomed} title={label}
      onClick={event => {
        if (dragged.current && event.detail !== 0) { dragged.current = false; return; }
        dragged.current = false;
        const box = event.currentTarget.getBoundingClientRect();
        setPan(!zoomed && event.detail !== 0 ? constrain({ x: (box.left + box.width / 2 - event.clientX) * (SCALE - 1), y: (box.top + box.height / 2 - event.clientY) * (SCALE - 1) }) : { x: 0, y: 0 });
        setZoomed(value => !value);
      }}
      onPointerDown={event => {
        dragged.current = false;
        if (!zoomed || !event.isPrimary || event.button !== 0) return;
        drag.current = { pointerId: event.pointerId, start: { x: event.clientX, y: event.clientY }, pan };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const current = drag.current;
        if (!current || current.pointerId !== event.pointerId) return;
        const dx = event.clientX - current.start.x, dy = event.clientY - current.start.y;
        if (!dragged.current && Math.hypot(dx, dy) < 5) return;
        dragged.current = true;
        setPanning(true);
        setPan(constrain({ x: current.pan.x + dx, y: current.pan.y + dy }));
      }}
      onPointerUp={finishDrag}
      onPointerCancel={event => { finishDrag(event); dragged.current = false; }}
      onLostPointerCapture={event => { if (drag.current?.pointerId === event.pointerId) { drag.current = null; setPanning(false); } }}
      onKeyDown={event => {
        if (!zoomed || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        const dx = event.key === 'ArrowLeft' ? 60 : event.key === 'ArrowRight' ? -60 : 0;
        const dy = event.key === 'ArrowUp' ? 60 : event.key === 'ArrowDown' ? -60 : 0;
        setPan(current => constrain({ x: current.x + dx, y: current.y + dy }));
      }}>
      <span className="lightbox-zoom-icon" aria-hidden="true">{zoomed ? <ZoomOut size={20} /> : <ZoomIn size={20} />}</span>
    </button>
  </div>;
}
