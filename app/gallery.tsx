'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Menu, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import type { Content, Language, Work } from '@/lib/content';
import { useGalleryMotion } from '@/lib/use-gallery-motion';
import { PantherScene } from '@/components/panther-scene';
import { PANTHER_IMAGE } from '@/components/panther-figure';
import { BrandLockup } from '@/components/brand-key';
import { StudioKey } from '@/components/studio-key';
import { ContactKeyOutline } from '@/components/contact-key-outline';
import { ZoomablePhoto } from '@/components/zoomable-photo';
import { WorkCarousel } from '@/components/work-carousel';
import { HeroCarousel } from '@/components/hero-carousel';
import { PageLoader } from '@/components/page-loader';
const copy = {
  ru: { work: 'Работы', studio: 'Студия', contact: 'Контакты', book: 'Записаться', eyebrow: 'Pain. Beauty. Forever.', gallery: 'Галерея работ', all: 'Все работы', back: 'Спина', sleeve: 'Рукава', chest: 'Грудь', legs: 'Ноги', detail: 'Детали', view: 'Смотреть работу', artist: 'Татуировка. Личная история.', note: 'Black & Grey / Индивидуальные проекты', discuss: 'Обсудим твою идею.', contactText: 'Расскажи, что хочется воплотить. Пришли референсы, примерный размер и место татуировки — обсудим детали и подберём время.', next: 'Следующая работа', previous: 'Предыдущая работа', close: 'Закрыть', booking: 'Начнём с твоей идеи', bookingText: 'Выбери, где тебе удобнее общаться. Можно сразу прислать идею или референс.', empty: 'Новые работы скоро появятся здесь.', index: 'Коллекция', original: 'Оригинальный цвет', toned: 'Единый тон', loadingError: 'Не удалось обновить галерею. Попробовать ещё раз' },
  en: { work: 'Work', studio: 'Studio', contact: 'Contact', book: 'Book a session', eyebrow: 'Pain. Beauty. Forever.', gallery: 'Tattoo gallery', all: 'All works', back: 'Back', sleeve: 'Sleeves', chest: 'Chest', legs: 'Legs', detail: 'Details', view: 'View work', artist: 'A tattoo.\nA personal story.', note: 'Black & Grey / Custom projects', discuss: 'Let’s talk about your idea.', contactText: 'Tell me what you have in mind. Share your references, approximate size and placement — we’ll discuss the details and find a time.', next: 'Next work', previous: 'Previous work', close: 'Close', booking: 'It starts with your idea', bookingText: 'Choose your preferred messenger. Feel free to share an idea or reference to get started.', empty: 'New works will appear here soon.', index: 'Collection', original: 'Original colour', toned: 'Gallery tone', loadingError: 'Could not refresh the gallery. Try again' },
};
export default function Gallery({ initial }: { initial: Content }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const finishLoading = useCallback(() => setLoading(false), []);
  const [content, setContent] = useState(initial), [lang, setLang] = useState<Language>('ru'), [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<Work | null>(null), [booking, setBooking] = useState(false), [menu, setMenu] = useState(false), [original, setOriginal] = useState(false), [error, setError] = useState(false);
  const t = copy[lang], works = content.works.filter(w => w.visible), filtered = works.filter(w => category === 'all' || w.category === category || w.additionalCategories?.some(c => c === category));
  useGalleryMotion(rootRef, `${content.revision}:${category}`);
  const text = (ru: string, en: string) => lang === 'ru' ? ru : en;
  const refresh = async () => { try { const res = await fetch('/api/content', { cache: 'no-store' }); if (!res.ok) throw new Error(); setContent(await res.json()); setError(false); } catch { setError(true); } };
  useEffect(() => {
    const saved = localStorage.getItem('nikki-language'); if (saved === 'en') setLang('en'); void refresh();
    const handler = () => { if (document.visibilityState === 'visible') void refresh(); };
    window.addEventListener('focus', handler); document.addEventListener('visibilitychange', handler);
    const channel = new BroadcastChannel('nikki-content'); channel.onmessage = () => void refresh();
    return () => { window.removeEventListener('focus', handler); document.removeEventListener('visibilitychange', handler); channel.close(); };
  }, []);
  useEffect(() => { document.documentElement.lang = lang; localStorage.setItem('nikki-language', lang); }, [lang]);
  function move(direction: number) { if (!selected || !works.length) return; setOriginal(false); setSelected(works[(works.findIndex(w => w.id === selected.id) + direction + works.length) % works.length]); }
  const socials = [['Telegram', content.telegram], ['WhatsApp', content.whatsapp], ['Instagram', content.instagram]];
  return <div ref={rootRef} className={`site tone-${content.tone}`}>
    <PageLoader lang={lang} sources={[PANTHER_IMAGE, '/brand/nikki-logobook-logo.svg', '/brand/nikki-wordmark.svg', '/brand/nikki-studio-key.svg', ...works.slice(0, 3).map(work => work.src)]} onReady={finishLoading} />
    <a className="skip-link" href="#work">{t.work}</a>
    <header className="site-header">
      <a href="#" className="wordmark header-brand" aria-label="THE NIKKI — Home"><BrandLockup /></a>
      <nav className="desktop-nav" aria-label={text('Главное меню', 'Main navigation')}><a href="#work">{t.work}</a><a href="#studio">{t.studio}</a><a href="#contact">{t.contact}</a></nav>
      <div className="header-actions"><div className="language" aria-label={text('Язык', 'Language')}><button aria-pressed={lang === 'ru'} onClick={() => setLang('ru')}>RU</button><span>/</span><button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button></div><button className="button dark header-book" onClick={() => setBooking(true)}>{t.book}<ArrowUpRight size={16} /></button><button className="mobile-menu icon-button" aria-label={text('Открыть меню', 'Open menu')} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button></div>
    </header>
    {menu && <nav className="mobile-nav"><a href="#work" onClick={() => setMenu(false)}>{t.work}</a><a href="#studio" onClick={() => setMenu(false)}>{t.studio}</a><a href="#contact" onClick={() => setMenu(false)}>{t.contact}</a><button onClick={() => { setMenu(false); setBooking(true); }}>{t.book}</button></nav>}
    <main>
      <section className="hero">
        <PantherScene brand={content.brand}>
          <div className="hero-top"><span>BLACK & GREY TATTOO</span><span>{content.cityEn}</span></div>
          <div className="hero-subline"><span>CUSTOM TATTOO</span><span>{t.eyebrow}</span><a href="#work">{t.work}<ArrowDown size={15} /></a></div>
        </PantherScene>
        {!!works.length && <HeroCarousel key={content.revision} works={works} lang={lang} onSelect={work => { setSelected(work); setOriginal(work.id === 'tiger'); }} />}
        <div className="hero-bottom reveal"><p>{text(content.headlineRu.replace(/с тобой/g, 'с\u00a0тобой'), content.headlineEn)}</p><button className="text-link" onClick={() => setBooking(true)}>{t.book}<ArrowUpRight size={18} /></button></div>
      </section>
      <section id="work" className="gallery-section section-pad">
        <div className="section-label"><span>01 / {t.index}</span><span>BLACK & GREY</span></div>
        <div className="section-heading reveal"><h2>{t.gallery}<sup>({String(works.length).padStart(2, '0')})</sup></h2><div className="filter-bar" role="group" aria-label={text('Категории работ', 'Work categories')}>{(['all', 'back', 'sleeve', 'chest', 'legs', 'detail'] as const).map(c => <button aria-pressed={category === c} className={category === c ? 'active' : ''} key={c} onClick={() => setCategory(c)}>{t[c]}</button>)}</div></div>
        {error && <button className="load-error" onClick={refresh}>{t.loadingError}</button>}
        {!!filtered.length && <WorkCarousel key={`${category}:${content.revision}`} works={filtered} lang={lang} suspended={loading || !!selected || booking} onSelect={work => { setSelected(work); setOriginal(false); }} />}
        {!filtered.length && <p className="gallery-empty">{t.empty}</p>}
        <div className="gallery-instagram"><p>{text('Все работы — в Instagram', 'All works — on Instagram')}</p><a className="text-link instagram-link" href={content.instagram} target="_blank" rel="noreferrer">@thenikkitattoo<ArrowUpRight size={18} /></a></div>
      </section>
      <section id="studio" className="studio-section section-pad reveal"><div className="section-label"><span>02 / {t.studio}</span><span>{text(content.cityRu, content.cityEn)}</span></div><StudioKey ready={!loading} label={text('Повернуть ключ', 'Turn the key')} hint="tap here" /><div className="studio-layout"><h2>{t.artist}</h2><div><span className="eyebrow">{t.note}</span>{text(content.aboutRu, content.aboutEn).split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}<button className="text-link" onClick={() => setBooking(true)}>{t.book}<ArrowUpRight size={18} /></button></div></div></section>
      <section id="contact" className="contact-section section-pad reveal"><ContactKeyOutline ready={!loading} /><div className="section-label"><span>03 / {t.contact}</span><span>LET’S CREATE SOMETHING PERSONAL</span></div><div className="contact-layout"><h2>{t.discuss}</h2><div><p>{t.contactText}</p><div className="social-list">{socials.map(([label, url]) => <a href={url} target="_blank" rel="noreferrer" key={label}>{label}<ArrowUpRight size={20} /></a>)}</div></div></div></section>
    </main>
    <footer><a href="#" className="wordmark footer-brand"><BrandLockup /></a><span>© {new Date().getFullYear()} THE NIKKI</span><span>{text(content.cityRu, content.cityEn)}</span></footer>
    <Dialog open={booking} onOpenChange={setBooking}><DialogContent className="booking-modal" showCloseButton={false}><DialogClose className="modal-close icon-button" aria-label={t.close}><X /></DialogClose><span className="wordmark">THE NIKKI</span><DialogTitle>{t.booking}</DialogTitle><DialogDescription>{t.bookingText}</DialogDescription><div className="social-list">{socials.map(([label, url]) => <a href={url} target="_blank" rel="noreferrer" key={label}>{label}<ArrowUpRight size={20} /></a>)}</div></DialogContent></Dialog>
    <Dialog open={!!selected} onOpenChange={v => { if (!v) setSelected(null); }}><DialogContent className="lightbox" showCloseButton={false} onKeyDown={e => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>{selected && <><DialogTitle className="sr-only">{text(selected.titleRu, selected.titleEn)}</DialogTitle><DialogDescription className="sr-only">THE NIKKI / Black & Grey</DialogDescription><DialogClose className="modal-close icon-button" aria-label={t.close}><X /></DialogClose><ZoomablePhoto key={selected.id} src={selected.src} alt={text(selected.titleRu, selected.titleEn)} tone={original ? 'original' : content.tone} lang={lang} /><div className="lightbox-bottom"><div><p>{text(selected.titleRu, selected.titleEn)}</p><button className="colour-toggle" onClick={() => setOriginal(!original)}>{original ? t.toned : t.original}</button></div><div className="lightbox-controls"><button className="icon-button" aria-label={t.previous} onClick={() => move(-1)}><ChevronLeft /></button><span>{String(works.findIndex(w => w.id === selected.id) + 1).padStart(2, '0')} / {String(works.length).padStart(2, '0')}</span><button className="icon-button" aria-label={t.next} onClick={() => move(1)}><ChevronRight /></button></div></div></>}</DialogContent></Dialog>
  </div>;
}
