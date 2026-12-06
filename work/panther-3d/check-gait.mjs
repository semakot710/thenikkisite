import fs from 'node:fs';
import {Bone,Group,Vector3} from './three-runtime.js';
import {createGait} from './gait.js';
const b=fs.readFileSync('public/panther/sculpture-3d/model.glb'),d=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),scene=new Group();
const nodes=d.nodes.map(n=>{const o=n.mesh===undefined?new Bone():new Group();o.name=n.name;if(n.translation)o.position.fromArray(n.translation);return o});
for(let i=0;i<nodes.length;i++)for(const j of d.nodes[i].children||[])nodes[i].add(nodes[j]);for(const i of d.scenes[0].nodes)scene.add(nodes[i]);
const gait=createGait(scene);let maxDrift=0,minClearance=Infinity,maxPlantError=0;
for(let k=0;k<=240;k++){
 const result=gait.apply(k/240);
 for(const [bone,bind]of gait.bind)maxDrift=Math.max(maxDrift,Math.abs(bone.position.length()-bind.position.length()));
 for(let i=0;i<4;i++){const y=result[i].position.y-gait.legs[i].floor;minClearance=Math.min(y,minClearance);if(result[i].stance)maxPlantError=Math.max(maxPlantError,Math.abs(y));}
}
console.log(JSON.stringify({maxBoneTranslationLengthDrift:maxDrift,minFootClearance:minClearance,maxPlantedFootError:maxPlantError,lengths:gait.legs.map(l=>({type:l.type,side:l.side,lengths:l.lengths}))},null,2));
