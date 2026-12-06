import assert from 'node:assert/strict';
import sharp from 'sharp';
import {LIMBS,sculpturePose,sculptureFoot,createSculptureMesh,TRAVEL_CYCLES,STRIDE,DUTY} from '../../lib/panther-sculpture.ts';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let maxError=0,minJoint=180,maxJoint=0,stanceError=0;
for(let f=0;f<720;f++)for(const l of LIMBS){const p=sculpturePose(l,f/720);for(let j=0;j<p.lengths.length;j++)maxError=Math.max(maxError,Math.abs(dist(p.joints[j],p.joints[j+1])-p.lengths[j]));const a=p.joints[0],b=p.joints[1],c=p.joints[2],ang=Math.acos(Math.max(-1,Math.min(1,((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))/(dist(a,b)*dist(c,b)))))*180/Math.PI;minJoint=Math.min(minJoint,ang);maxJoint=Math.max(maxJoint,ang);if(p.foot.phase<.64){const next=sculptureFoot(l,f/720+1e-5);stanceError=Math.max(stanceError,Math.abs((next.x-p.foot.x)/1e-5-STRIDE/DUTY));}}
const {data,info}=await sharp('public/panther/sculpture/parts-dark.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});const mesh=createSculptureMesh();
const alpha=i=>{const x=Math.min(info.width-1,Math.max(0,Math.round(mesh.uvs[i*2]*info.width))),y=Math.min(info.height-1,Math.max(0,Math.round(mesh.uvs[i*2+1]*info.height)));return data[(y*info.width+x)*4+3]/255*mesh.masks[i];};
const active=[];for(let k=0;k<mesh.indices.length;k+=3){const ids=[...mesh.indices.slice(k,k+3)];if(mesh.kinds[ids[0]]>0)continue;if(ids.every(i=>alpha(i)>.8))active.push(ids);}
let inversions=0,minArea=Infinity,maxArea=0,first;
for(let f=0;f<120;f++){const p=mesh.pose((f/120-.06)/TRAVEL_CYCLES);for(const [a,b,c] of active){const area=-(p[2*b]-p[2*a])*(p[2*c+1]-p[2*a+1])+(p[2*b+1]-p[2*a+1])*(p[2*c]-p[2*a]);if(area<=0){inversions++;first??={f,a,b,c,area}}minArea=Math.min(minArea,area);maxArea=Math.max(maxArea,area);}}
console.log(JSON.stringify({poses:2880,meshFrames:120,maxBoneError:maxError,stanceVelocityError:stanceError,jointAngles:[minJoint,maxJoint],inversions,minArea,maxArea,first},null,2));
assert(maxError<1e-8,'Bone lengths');assert(stanceError<1e-4,'Ground contact');assert(inversions===0,'Folded opaque triangles');
