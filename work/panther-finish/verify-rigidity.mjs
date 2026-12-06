import assert from 'node:assert/strict';
import {createWalkMesh} from '../../lib/panther-walk.ts';
import {TRAVEL_CYCLES} from '../../lib/panther-gait.ts';
const mesh=createWalkMesh(),regions={fore:[[795,850],[1000,1065],[1190,1205]],hind:[[695,795],[945,970],[1067,1083],[1165,1205]]};
const triangles=[];
for(let i=0;i<mesh.indices.length;i+=3){
 const ids=Array.from(mesh.indices.slice(i,i+3));
 if(ids.some(n=>mesh.bodyLayers[n]!==0))continue;
 const source=ids.map(n=>[mesh.uvs[n*2]*1254,mesh.uvs[n*2+1]*1254]);
 const fore=source[0][0]>700,scale=fore?.85:.84;
 if(!regions[fore?'fore':'hind'].some(([a,b])=>source.every(p=>p[1]>=a&&p[1]<=b)))continue;
 triangles.push({ids,lengths:source.map((p,j)=>Math.hypot(p[0]-source[(j+1)%3][0],p[1]-source[(j+1)%3][1])*scale)});
}
assert(triangles.length>1000,'Rigid bone sections were not sampled');
let error=0;
for(let f=0;f<240;f++){
 const p=mesh.pose(f/240/TRAVEL_CYCLES);
 for(const t of triangles)for(let j=0;j<3;j++){
  const a=t.ids[j],b=t.ids[(j+1)%3];
  error=Math.max(error,Math.abs(Math.hypot(p[2*a]-p[2*b],p[2*a+1]-p[2*b+1])-t.lengths[j]));
 }
}
assert(error<.00025,`A straight bone section changes shape: ${error}`);
console.log(JSON.stringify({status:'PASS',frames:240,rigidTriangles:triangles.length,maxShapeErrorPixels:error}));
