import Gallery from './gallery';
import { initialContent } from '@/lib/content';
import { assetPath } from '@/lib/asset-path';

export default function Home() {
  return <Gallery initial={{
    ...initialContent,
    works: initialContent.works.filter(work => work.visible).map(work => ({
      ...work,
      src: assetPath(work.src),
    })),
  }} />;
}
