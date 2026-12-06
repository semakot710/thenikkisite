import './brand-key.css';

export function BrandKey({ className = '' }: { className?: string }) {
  return <img className={`nikki-key ${className}`} src="/brand/nikki-logobook-key.svg" alt="" aria-hidden="true" width={1016} height={490} />;
}

export function BrandLockup() {
  return <span className="brand-lockup"><img className="brand-lockup-logo" src="/brand/nikki-logobook-logo.svg" alt="THE NIKKI — TATTOO GALLERY" width={358} height={317} /></span>;
}
