import { assetPath } from '@/lib/asset-path';
import './brand-key.css';

export function BrandKey({ className = '' }: { className?: string }) {
  return <img className={`nikki-key ${className}`} src={assetPath('/brand/nikki-logobook-key.svg')} alt="" aria-hidden="true" width={1016} height={490} />;
}

export function BrandLockup() {
  return <span className="brand-lockup"><img className="brand-lockup-logo" src={assetPath('/brand/nikki-logobook-logo.svg')} alt="THE NIKKI — TATTOO GALLERY" width={358} height={317} /></span>;
}
