import {LIMBS,sculpturePose,createSculptureMesh,TRAVEL_CYCLES} from '../../lib/panther-sculpture.ts';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let maxError=0,worst;
for(let f=0;f<720;f++)for(let i=0;i<4;i++){const p=sculpturePose(LIMBS[i],f/720);for(let j=0;j<p.lengths.length;j++){const error=Math.abs(dist(p.joints[j],p.joints[j+1])-p.lengths[j]);if(error>maxError){maxError=error;worst={f,i,j,error,foot:p.foot,joints:p.joints}}}}
console.log({maxError,worst});
