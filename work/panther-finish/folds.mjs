import assert from 'node:assert/strict';
import sharp from 'sharp';
import {LIMBS,limbPose,footSample,TRAVEL_CYCLES,TRAVEL_DISTANCE,STRIDE,DUTY_FACTOR,advanceTravel} from '../../lib/panther-gait.ts';
import {createWalkMesh} from '../../lib/panther-walk.ts';
const {data,info}=await sharp('public/panther/articulated-v3/parts.webp').raw().toBuffer({resolveWithObject:true});
let boneError=0,slide=0,jointStep=0,seam=0;
for(const limb of LIMBS){
 for(let i=0;i<720;i++){
  const p=limbPose(limb,i/720),next=limbPose(limb,(i+1)/720);
  p.joints.forEach((v,j)=>{
   assert(v.every(Number.isFinite));jointStep=Math.max(jointStep,Math.hypot(v[0]-next.joints[j][0],v[1]-next.joints[j][1]));
   if(j<p.lengths.length)boneError=Math.max(boneError,Math.abs(Math.hypot(v[0]-p.joints[j+1][0],v[1]-p.joints[j+1][1])-p.lengths[j]));
  });
  if(!p.foot.swing&&p.foot.phase<limb.duty-.002){const a=footSample(limb,i/720),b=footSample(limb,i/720+.001);slide=Math.max(slide,Math.abs(b.x-a.x+.001*STRIDE/DUTY_FACTOR));}
 }
 const a=limbPose(limb,0),b=limbPose(limb,1);a.joints.forEach((v,j)=>seam=Math.max(seam,Math.hypot(v[0]-b.joints[j][0],v[1]-b.joints[j][1])));
}
assert(boneError<1e-8,'A bone changes length');assert(slide<1e-8,'Grounded toe slides');assert(seam<1e-8,'Loop seam');assert(jointStep<5,'Joint jumps');
for(const [a,b]of[[0,2],[1,3]])for(let i=0;i<100;i++){
 const first=footSample(LIMBS[a],i/100),second=footSample(LIMBS[b],i/100+.5);
 assert.equal(first.swing,second.swing,'Left/right alternation fails');
 assert(Math.abs(first.x-LIMBS[a].footCenter-second.x+LIMBS[b].footCenter)<1e-8);
}
assert(Math.abs(TRAVEL_CYCLES*STRIDE/DUTY_FACTOR-TRAVEL_DISTANCE)<1e-8);
const mesh=createWalkMesh(),{indices,uvs,masks}=mesh;
assert(mesh.positions.length/2<65536);
const visible=[];
for(let i=0;i<indices.length;i+=3){
 const a=indices[i],b=indices[i+1],c=indices[i+2];
 const x=Math.round((uvs[2*a]+uvs[2*b]+uvs[2*c])/3*1254),y=Math.round((uvs[2*a+1]+uvs[2*b+1]+uvs[2*c+1])/3*1254);
 if(x<0||x>=info.width||y<0||y>=info.height||data[(y*info.width+x)*4+3]<220)continue;
 const sourceArea=(uvs[2*b]-uvs[2*a])*(uvs[2*c+1]-uvs[2*a+1])-(uvs[2*b+1]-uvs[2*a+1])*(uvs[2*c]-uvs[2*a]);
 visible.push({a,b,c,x,y,sourceArea});
}
const folds=[];let inverted=0,minRatio=Infinity,bounds=[Infinity,Infinity,-Infinity,-Infinity];
for(let f=0;f<240;f++){
 const p=mesh.pose(f/240/TRAVEL_CYCLES);
 for(const {a,b,c,x,y,sourceArea}of visible){
  if(y>520&&(p[2*a+1]+p[2*b+1]+p[2*c+1])/3<350)continue;
  if(masks[a]+masks[b]+masks[c]<.3)continue;
  const area=(p[2*b]-p[2*a])*(p[2*c+1]-p[2*a+1])-(p[2*b+1]-p[2*a+1])*(p[2*c]-p[2*a]);
  const orientation=mesh.orientations[a];
  const ratio=area*orientation/Math.max(.00001,Math.abs(sourceArea*1254*1254));if(ratio<=0){inverted++;folds.push({f,x,y,py:Math.round((p[2*a+1]+p[2*b+1]+p[2*c+1])/3),ratio});}minRatio=Math.min(minRatio,ratio);
  for(const n of[a,b,c]){assert(Number.isFinite(p[2*n]+p[2*n+1]));bounds=[Math.min(bounds[0],p[2*n]),Math.min(bounds[1],p[2*n+1]),Math.max(bounds[2],p[2*n]),Math.max(bounds[3],p[2*n+1])];}
 }
}
if(inverted){console.log(JSON.stringify(folds.sort((a,b)=>a.ratio-b.ratio).slice(0,30)));process.exit(1);}
assert(bounds[0]>=0&&bounds[1]>=0&&bounds[2]<=1254&&bounds[3]<=627,'Silhouette clipped by canvas');
for(const hz of [15,30,60,120]){
 let s={position:0,velocity:0};for(let i=0;i<20*hz;i++)s=advanceTravel(s,i<5*hz?1:i<10*hz?0:.5,1/hz);
 assert(Math.abs(s.position-.5)<1e-5,'Scroll animation does not settle');
}
console.log(JSON.stringify({status:'PASS',gaitSamples:2880,meshFrames:240,boneError,groundedToeSlide:slide,jointStepAt720Samples:jointStep,loopSeam:seam,invertedOpaqueTriangles:inverted,minSurfaceAreaRatio:minRatio,bounds},null,2));
