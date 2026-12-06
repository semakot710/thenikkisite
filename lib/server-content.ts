import { env } from 'cloudflare:workers';
import { initialContent, type Content } from './content';
import { getChatGPTUser } from '@/app/chatgpt-auth';
import { z } from 'zod';

export async function isAdmin() {
  const user = await getChatGPTUser();
  if (!user) return false;
  if (process.env.NODE_ENV === 'development' && user.userId === 'local_seedy') return true;
  return !!env.ADMIN_USER_ID && user.userId === env.ADMIN_USER_ID;
}
export async function readContent(): Promise<Content> {
  if (!env.DB) throw new Error('Database unavailable');
  const row = await env.DB.prepare('SELECT payload, revision FROM site_content WHERE id = 1').first<{payload: string; revision: number}>();
  return row ? {...JSON.parse(row.payload), revision: row.revision} : initialContent;
}
const str = z.string().trim().min(1).max(400);
const social = (hosts: string[]) => z.string().url().refine(s => { const u = new URL(s); return u.protocol === 'https:' && hosts.includes(u.hostname) && !u.username && !u.password; }, 'Проверьте ссылку на соцсеть');
export const contentSchema = z.object({
  brand: str.max(40), cityRu: str, cityEn: str, headlineRu: str, headlineEn: str,
  aboutRu: z.string().trim().min(1).max(3000), aboutEn: z.string().trim().min(1).max(3000),
  telegram: social(['t.me']), whatsapp: social(['wa.me']), instagram: social(['www.instagram.com', 'instagram.com']),
  tone: z.enum(['mono','muted','original']), revision: z.number().int().nonnegative(),
  works: z.array(z.object({id: z.string().min(1).max(80), src: z.string().regex(/^\/(works\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)|api\/images\/[a-zA-Z0-9._-]+)$/), titleRu: str, titleEn: str, category: z.enum(['back','sleeve','chest','legs','detail']), additionalCategories: z.array(z.enum(['back','sleeve','chest','legs','detail'])).max(4).optional(), visible: z.boolean(), position: z.string().regex(/^\d{1,3}% \d{1,3}%$/).optional()})).max(300),
}).strict().refine(c => new Set(c.works.map(w => w.id)).size === c.works.length, 'Повторяющиеся работы');
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  return origin === new URL(request.url).origin;
}
export async function writeContent(content: Content) {
  if (!env.DB) throw new Error('Database unavailable');
  const revision = content.revision + 1;
  const payload = JSON.stringify({...content, revision});
  const result = await env.DB.prepare('INSERT INTO site_content (id, payload, revision) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, revision = excluded.revision WHERE site_content.revision = ?').bind(payload, revision, content.revision).run();
  if (!result.meta.changes) return null;
  return {...content, revision};
}
