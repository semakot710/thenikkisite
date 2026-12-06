import { requireChatGPTUser } from '@/app/chatgpt-auth';
import { isAdmin } from '@/lib/server-content';
import Admin from './panel';
export const dynamic = 'force-dynamic';
export const metadata = {title: 'THE NIKKI — Управление сайтом', robots: {index: false, follow: false}};
export default async function AdminPage() {
  await requireChatGPTUser('/admin');
  if (!await isAdmin()) return <main style={{padding:60}}><h1>Доступ только для владельца</h1><a href="/">На сайт</a></main>;
  return <Admin />;
}
