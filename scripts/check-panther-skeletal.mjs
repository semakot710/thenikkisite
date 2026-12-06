import assert from 'node:assert/strict';
import {LIMBS,GROUND,DUTY,STRIDE,TRAVEL_CYCLES,sculpturePose,createSculptureMesh} from '../lib/panther-skeletal.ts';

// Check the complete IK cycle and its scroll-space contact constraint.
let boneError=0,contactError=0,loopError=0;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
for(let sample=0;sample<720;sample++)for(const limb of LIMBS){
  const cycle=sample/720,pose=sculpturePose(limb,cycle),next=sculpturePose(limb,cycle+1);
  pose.joints.slice(1).forEach((joint,i)=>{
    boneError=Math.max(boneError,Math.abs(distance(joint,pose.joints[i])-pose.lengths[i]));
    loopError=Math.max(loopError,distance(joint,next.joints[i+1]));
  });
  assert.ok(pose.foot.y<=GROUND-(limb.near?0:5)+1e-8,'Paw penetrates floor');
  if(pose.foot.phase<DUTY-1e-5){
    const delta=1e-6,future=sculpturePose(limb,cycle+delta);
    // Convert world travel to the 1254px rig frame. The support foot must
    // exactly cancel the traveller displacement in either scroll direction.
    const travelPerCycle=(1254*.56/1.04)/TRAVEL_CYCLES;
    contactError=Math.max(contactError,Math.abs(future.foot.x-pose.foot.x-travelPerCycle*delta));
    assert.equal(pose.foot.y,GROUND-(limb.near?0:5));
    const toe=pose.joints.at(-1),ankle=pose.joints.at(-2),restToe=pose.rest.at(-1),restAnkle=pose.rest.at(-2);
    assert.ok(Math.abs((toe[1]-ankle[1])-(restToe[1]-restAnkle[1]))<1e-8,'Support pad tilted');
  }
}
assert.ok(boneError<1e-8,`Bone length error ${boneError}`);
assert.ok(contactError<1e-8,`Planted paw slides ${contactError}`);
assert.ok(loopError<1e-8,`Cycle seam ${loopError}`);
assert.equal(STRIDE/DUTY,(1254*.56/1.04)/TRAVEL_CYCLES);
const mesh=createSculptureMesh(),forward=[];
const start=performance.now();
for(let i=0;i<=120;i++){
  const pose=mesh.pose(i/120).slice();
  assert.ok(pose.every(Number.isFinite),'Non-finite mesh vertex');
  forward.push(pose);
}
const poseMs=(performance.now()-start)/121;
for(let i=120;i>=0;i--)assert.deepEqual(mesh.pose(i/120),forward[i],'Reverse changes the pose');
assert.notDeepEqual(forward[0],forward[30],'Mesh does not deform');
console.log(JSON.stringify({samples:720,vertices:mesh.positions.length/2,triangles:mesh.indices.length/3,maxBoneError:boneError,maxContactError:contactError,maxLoopError:loopError,reverse:'121 exact matches',meanPoseMs:+poseMs.toFixed(2)},null,2));
