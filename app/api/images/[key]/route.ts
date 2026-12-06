import { env } from 'cloudflare:workers';
export async function GET(_request: Request, context: {params: Promise<{key: string}>}) {
  const {key} = await context.params;
  if (!/^[a-zA-Z0-9._-]+\.(jpg|png|webp)$/.test(key)) return new Response('Not found', {status:404});
  try {
    const image = await env.BUCKET?.get(key); if (!image) return new Response('Not found', {status:404});
    return new Response(image.body, {headers:{'Content-Type':image.httpMetadata?.contentType || 'application/octet-stream','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
  } catch {return new Response('Image unavailable', {status:503});}
}
