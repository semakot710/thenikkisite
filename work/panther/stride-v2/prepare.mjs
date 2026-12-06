import fs from 'node:fs/promises';
import sharp from 'sharp';
const dir='work/panther/stride-v2',out='public/panther/stride-v2';
const cells=[];
for(let i=0;i<8;i++){
 const file=`${dir}/frame-${i}.png`;
 // Lossless source alpha is kept; only atlas packing and flow input sizing occur here.
 await sharp(file).flatten({background:'#fff'}).png().toFile(`${dir}/flow-${i}.png`);
 const {data,info}=await sharp(file).raw().toBuffer({resolveWithObject:true});
 // Remove the generated alpha floor and make the interior fully opaque.
 // This preserves feathered fur edges while preventing a faint rectangular matte.
 for(let p=3;p<data.length;p+=4)data[p]=Math.max(0,Math.min(255,Math.round((data[p]-2)*255/251)));
 const cleaned=await sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).png().toBuffer();
 cells.push({input:cleaned,left:i%2*640,top:Math.floor(i/2)*320});
 if(i===0)await sharp(cleaned).webp({quality:100,alphaQuality:100,effort:6}).toFile(`${out}/poster.webp`);
}
await sharp({create:{width:1280,height:1280,channels:4,background:'#00000000'}}).composite(cells).webp({quality:100,alphaQuality:100,effort:6}).toFile(`${out}/walk.webp`);
const old=await fs.readFile('work/panther/refined/pack-flow.mjs','utf8');
await fs.writeFile(`${dir}/pack-flow.mjs`,old.replaceAll('panther/refined','panther/stride-v2').replace('.blur(6)','.blur(2)'));
