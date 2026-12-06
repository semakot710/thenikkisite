import assert from 'node:assert/strict';
import sharp from 'sharp';
import {createWalkMesh} from '../../lib/panther-walk.ts';
import {TRAVEL_CYCLES} from '../../lib/panther-gait.ts';
const {data,info}=await sharp('public/panther/articulated-v3/parts.webp').raw().toBuffer({resolveWithObject:true});
const mesh=createWalkMesh();const {uvs,indices}=mesh;
let bounds=[Infinity,Infinity,-Infinity,-Infinity],folds=0,minArea=Infinity,worst;
for(let frame=0;frame<120;frame++){
 const p=mesh.pose((frame/120)/TRAVEL_CYCLES);
 for(let i=0;i<indices.length;i+=3){
 const a=indices[i],b=indices[i+1],c=indices[i+2];
 const x=Math.round((uvs[a*2]+uvs[b*2]+uvs[c*2])/3*1254),y=Math.round((uvs[a*2+1]+uvs[b*2+1]+uvs[c*2+1])/3*1254);
 if(y>520||data[(y*info.width+x)*4+3]<200)continue;
 const area=-((p[b*2]-p[a*2])*(p[c*2+1]-p[a*2+1])-(p[b*2+1]-p[a*2+1])*(p[c*2]-p[a*2]));
 if(area<minArea){minArea=area;worst={frame,x,y,area};}if(area<=0)folds++;
 for(const n of[a,b,c]){assert(Number.isFinite(p[n*2]+p[n*2+1]));bounds=[Math.min(bounds[0],p[n*2]),Math.min(bounds[1],p[n*2+1]),Math.max(bounds[2],p[n*2]),Math.max(bounds[3],p[n*2+1])];}
 }
}
console.log({folds,minArea,worst,bounds});assert.equal(folds,0);assert(bounds[0]>=0&&bounds[1]>=0&&bounds[2]<=1254&&bounds[3]<=627);
