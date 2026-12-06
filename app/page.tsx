import Gallery from './gallery';
import { initialContent } from '@/lib/content';
import { readContent } from '@/lib/server-content';
export const dynamic = 'force-dynamic';
export default async function Home() { let content = initialContent; try {content = await readContent();} catch {} return <Gallery initial={{...content, works:content.works.filter(w=>w.visible)}} />; }
