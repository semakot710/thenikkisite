import assert from 'node:assert/strict';
import sharp from 'sharp';
import {LIMBS,limbPose,footSample,limbSkin,blendRigid,transformPoint,DUTY_FACTOR,STRIDE,TRAVEL_CYCLES,TRAVEL_DISTANCE,advanceTravel} from '../../lib/panther-gait.ts';

let boneError=0,widthError=0,slide=0,maxJointDelta=0;
// Regression for the requested longer stride, measured in stage coordinates.
for(const limb of LIMBS) {
  const touchdown=footSample(limb,limb.contact);
  const liftoff=footSample(limb,limb.contact+limb.duty);
  assert(touchdown.x-liftoff.x>=230*2,'The long step regressed to a short shuffle');
}
for(const limb of LIMBS) {
  for(let i=0;i<720;i++) {
    const cycle=i/720,pose=limbPose(limb,cycle),next=limbPose(limb,cycle+1/720);
    pose.joints.forEach((p,j)=>{
      assert(p.every(Number.isFinite));
      maxJointDelta=Math.max(maxJointDelta,Math.hypot(p[0]-next.joints[j][0],p[1]-next.joints[j][1]));
      if(j<pose.lengths.length)boneError=Math.max(boneError,Math.abs(Math.hypot(p[0]-pose.joints[j+1][0],p[1]-pose.joints[j+1][1])-pose.lengths[j]));
    });
    for(let y=830;y<1190;y+=7) {
      const skin=limbSkin(limb,y),q=blendRigid(pose.bones[skin.a],pose.bones[skin.b],skin.weight);
      const x=limb.fore?890:250;
      const a=transformPoint([(x-25)*limb.scale,y*limb.scale],q);
      const b=transformPoint([(x+25)*limb.scale,y*limb.scale],q);
      widthError=Math.max(widthError,Math.abs(Math.hypot(b[0]-a[0],b[1]-a[1])-50*limb.scale));
    }
    if(!pose.foot.swing&&pose.foot.phase<limb.duty-.002) {
      const dt=.001,a=footSample(limb,cycle),b=footSample(limb,cycle+dt);
      slide=Math.max(slide,Math.abs(b.x-a.x+dt*STRIDE/DUTY_FACTOR));
      assert.equal(a.y,b.y,'Ground contact bounces');
    }
  }
  // The swing joins support continuously at both ends, including the loop seam.
  const epsilon=1e-5;
  for(const boundary of [limb.contact,limb.contact+limb.duty]) {
    const before=footSample(limb,boundary-epsilon),at=footSample(limb,boundary),after=footSample(limb,boundary+epsilon);
    assert(Math.abs((at.x-before.x)/epsilon-(after.x-at.x)/epsilon)<.5,'Horizontal velocity jumps');
    assert(Math.abs((at.y-before.y)/epsilon-(after.y-at.y)/epsilon)<.5,'Vertical velocity jumps');
  }
  const at=limbPose(limb,.137),loop=limbPose(limb,1.137);
  at.joints.forEach((p,i)=>assert(Math.hypot(p[0]-loop.joints[i][0],p[1]-loop.joints[i][1])<1e-8,'Cycle does not close'));
}
for(const [a,b] of [[0,2],[1,3]]) {
  for(let sample=0;sample<100;sample++) {
    const cycle=(sample+.5)/100;
    const first=footSample(LIMBS[a],cycle),opposite=footSample(LIMBS[b],cycle+.5);
    assert(Math.abs(first.x-LIMBS[a].footCenter-opposite.x+LIMBS[b].footCenter)<1e-8);
    assert.equal(first.swing,opposite.swing,'Opposite legs do not alternate');
  }
}
assert(boneError<1e-8,'Bones change length');
assert(widthError<1e-8,'Leg width changes');
assert(slide<1e-8,'Planted foot slides');
assert(maxJointDelta<5,'Joint snaps');
assert(Math.abs(TRAVEL_CYCLES*STRIDE/DUTY_FACTOR-TRAVEL_DISTANCE)<1e-8,'Stride and world travel disagree');
for(const hz of [30,60,120]) {
  let state={position:0,velocity:0};
  for(let frame=0;frame<24*hz;frame++) {
    const target=frame<6*hz?1:frame<12*hz?0:.55;
    const previous=state;state=advanceTravel(state,target,1/hz);
    assert(state.position>=0&&state.position<=1);
    assert(Math.abs(state.velocity)*TRAVEL_CYCLES<=1/1.5+1e-8,'Playback too fast');
    assert(Math.abs(state.velocity)<=1/3+1e-8,'Longer strides accelerate scene travel');
    assert(Math.abs(state.velocity-previous.velocity)*hz<1.40001,'Abrupt start or reversal');
  }
  assert(Math.abs(state.position-.55)<1e-4,'Scroll fails to settle');
}
// Inspect the actual opaque texture, including the thick inside of the stifle.
// A mathematically constant width alone would not catch a folded joint surface.
const {data,info}=await sharp(new URL('../../public/panther/articulated-v3/parts.webp',import.meta.url).pathname).raw().toBuffer({resolveWithObject:true});
let foldedTriangles=0,minArea=Infinity;
for(const limb of LIMBS) {
  const x0=limb.fore?810:175,x1=limb.fore?1048:482;
  for(let i=0;i<240;i++) {
    const pose=limbPose(limb,i/240);
    const point=(x,y)=>{const w=limbSkin(limb,y);return transformPoint([x*limb.scale,y*limb.scale],blendRigid(pose.bones[w.a],pose.bones[w.b],w.weight));};
    for(let y=800;y<1184;y+=5)for(let x=x0;x<x1;x+=5) {
      if(data[(Math.round(y+2)*info.width+Math.round(x+2))*4+3]<200)continue;
      const a=point(x,y),b=point(x+5,y),c=point(x,y+5),d=point(x+5,y+5);
      for(const [u,v,w] of [[a,b,c],[b,d,c]]) {
        if((u[1]+v[1]+w[1])/3<355)continue; // Fully covered attachment inside the torso.
        const area=(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]);
        minArea=Math.min(minArea,area);if(area<=0)foldedTriangles++;
      }
    }
  }
}
assert.equal(foldedTriangles,0,'Visible limb surface folds over itself');
console.log(JSON.stringify({samples:2880,boneError,widthError,plantedFootSlide:slide,maxJointDelta,foldedTriangles,minTriangleArea:minArea,cyclesAcrossScene:TRAVEL_CYCLES,status:'PASS'},null,2));
