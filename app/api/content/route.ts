import { contentSchema, readContent, writeContent, isAdmin, sameOrigin } from '@/lib/server-content';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  try {
    const content = await readContent();
    if (!(new URL(request.url).searchParams.get('admin') === '1' && await isAdmin())) content.works = content.works.filter(w => w.visible);
    return Response.json(content, {headers:{'Cache-Control':'no-store'}});
  } catch(error) { console.error('Content read failed', error); return Response.json({error:'Не удалось загрузить галерею. Попробуйте ещё раз.'}, {status:503}); }
}
export async function PUT(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return Response.json({error:'Доступ запрещён'}, {status:403});
  try {
    const raw = await request.text();
    if (raw.length > 500000) return Response.json({error:'Слишком много данных'}, {status:413});
    const parsed = contentSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return Response.json({error:'Проверьте названия, ссылки и заполнение полей.'}, {status:400});
    const updated = await writeContent(parsed.data);
    if (!updated) return Response.json({error:'Сайт изменён в другой вкладке. Обновите страницу перед сохранением.'}, {status:409});
    return Response.json(updated);
  } catch(error) {console.error('Content save failed', error); return Response.json({error:'Не удалось сохранить. Ваши изменения остались в форме.'}, {status:503});}
}
