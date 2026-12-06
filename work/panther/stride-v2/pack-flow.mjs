import fs from 'node:fs/promises';
import sharp from 'sharp';

const width=640,height=320,atlasWidth=1280;
const atlas=Buffer.alloc(atlasWidth*1280*4,128);
for(let frame=0;frame<8;frame++){
  const files=await Promise.all(['forward','back'].map(direction=>fs.readFile(`work/panther/stride-v2/flow-${frame}-${direction}.bin`)));
  for(let channel=0;channel<4;channel++){
    const values=Buffer.alloc(width*height);
    for(let pixel=0;pixel<width*height;pixel++){
      const value=files[Math.floor(channel/2)].readFloatLE(pixel*8+(channel%2)*4);
      values[pixel]=Math.max(0,Math.min(255,Math.round(128+value)));
    }
    // Smooth flow, not the photograph: abrupt vectors at occlusions tear paw contours.
    const smooth=await sharp(values,{raw:{width,height,channels:1}}).blur(2).toColourspace('b-w').raw().toBuffer();
    if(smooth.length!==width*height)throw new Error('Unexpected motion-map dimensions');
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const destination=((Math.floor(frame/2)*height+y)*atlasWidth+(frame%2)*width+x)*4;
      atlas[destination+channel]=smooth[y*width+x];
    }
  }
}
// Copy raw channels directly: alpha here holds backward Y motion, not opacity.
await sharp(atlas,{raw:{width:1280,height:1280,channels:4}}).png().toFile('public/panther/stride-v2/flow.png');
