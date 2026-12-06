import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { transform } from 'esbuild';
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json'};
createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let path=resolve(root,`.${pathname.startsWith('/panther/')?'/public'+pathname:pathname}`);if(!path.startsWith(root+sep))throw Error();if(pathname.endsWith('/'))path+='/index.html';if(!extname(path))path+='.ts';let data=await readFile(path);let type=mime[extname(path)];if(extname(path)==='.ts'){data=(await transform(data.toString(),{loader:'ts',format:'esm',target:'es2020'})).code;type='text/javascript';}res.writeHead(200,{'Content-Type':type||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch(e){res.writeHead(404).end(e.message);}}).listen(5176,'127.0.0.1',()=>console.log('Skeleton preview: http://127.0.0.1:5176/work/panther-skeletal/'));
