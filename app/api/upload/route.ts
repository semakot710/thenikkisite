import { env } from 'cloudflare:workers';
import { isAdmin, sameOrigin } from '@/lib/server-content';
export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return Response.json({error:'Доступ запрещён'}, {status:403});
  if (Number(request.headers.get('content-length') || 0) > 21000000) return Response.json({error:'Максимальный размер фотографии — 20 МБ.'}, {status:413});
  try {
    const form = await request.formData(); const file = form.get('file');
    if (!(file instanceof File) || file.size > 20000000 || file.size === 0) return Response.json({error:'Выберите фотографию до 20 МБ.'}, {status:400});
    const bytes = new Uint8Array(await file.arrayBuffer());
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
    const webp = new TextDecoder().decode(bytes.slice(0,4)) === 'RIFF' && new TextDecoder().decode(bytes.slice(8,12)) === 'WEBP';
    if (!jpeg && !png && !webp) return Response.json({error:'Используйте JPG, PNG или WebP. HEIC предварительно сохраните как JPG.'}, {status:400});
    if (!env.BUCKET) throw new Error('Storage unavailable');
    const type = jpeg ? 'image/jpeg' : png ? 'image/png' : 'image/webp';
    const key = `${crypto.randomUUID()}.${jpeg ? 'jpg' : png ? 'png' : 'webp'}`;
    await env.BUCKET.put(key, bytes, {httpMetadata:{contentType:type}});
    return Response.json({src:`/api/images/${key}`});
  } catch(error) {console.error('Upload failed', error);return Response.json({error:'Не удалось загрузить фотографию. Попробуйте ещё раз.'},{status:503});}
}
