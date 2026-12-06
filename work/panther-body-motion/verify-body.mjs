import assert from 'node:assert/strict';
import {createBodyFrame,torsoPoint} from '../../lib/panther-body.ts';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
let depthError=0,spineError=0,headError=0,abdomenTravel=0,minLength=Infinity,maxLength=0,minTail=Infinity,maxTail=0;
const landmarks=[[400,120],[650,340],[880,100],[1150,140]];
const ranges=landmarks.map(()=>[Infinity,-Infinity]);
for(let i=0;i<720;i++){
  const frame=createBodyFrame(i/720);
  const tailLength=frame.tail.slice(1).reduce((length,p,j)=>length+Math.hypot(p.x-frame.tail[j].x,p.y-frame.tail[j].y),0);
  minTail=Math.min(minTail,tailLength);maxTail=Math.max(maxTail,tailLength);
  // Rotating the body must not make its cross sections thinner or thicker.
  for(let x=304;x<1200;x+=16){
    depthError=Math.max(depthError,Math.abs(distance(frame.map([x,80]),frame.map([x,340]))-260));
  }
  let length=0;
  for(let x=320;x<1056;x+=8)length+=distance(frame.map([x,202]),frame.map([x+8,202]));
  spineError=Math.max(spineError,Math.abs(length-736));
  headError=Math.max(headError,Math.abs(distance(torsoPoint([1080,90],frame),torsoPoint([1210,150],frame))-Math.hypot(130,60)));
  const core=distance(frame.map([420,202]),frame.map([900,202]));
  minLength=Math.min(minLength,core);maxLength=Math.max(maxLength,core);
  abdomenTravel=Math.max(abdomenTravel,distance(torsoPoint([650,340],frame),frame.map([650,340])));
  landmarks.forEach((p,j)=>{const y=torsoPoint(p,frame)[1];ranges[j][0]=Math.min(ranges[j][0],y);ranges[j][1]=Math.max(ranges[j][1],y);});
}
assert(depthError<1e-9,'Body width pulses');
assert(spineError<1e-9,'Spine stretches');
assert(headError<1e-9,'Skull deforms');
assert(maxTail-minTail<1e-9,'Tail changes length');
assert(maxLength-minLength<1,'Torso telescopes');
assert(abdomenTravel<260*.02,'Abdomen changes by more than 2% of the original rib-cage depth');
// A walking cat keeps its trunk quiet; requiring >10 px forced exaggerated bobbing.
for(const [lo,hi]of ranges){assert(hi-lo>2,'A body region stays frozen');assert(hi-lo<45,'Body motion is exaggerated');}
for(const p of landmarks){
  assert(distance(torsoPoint(p,createBodyFrame(0)),torsoPoint(p,createBodyFrame(1)))<1e-9,'Body loop jumps');
}
console.log(JSON.stringify({status:'PASS',frames:720,depthError,spineError,headError,torsoLengthVariation:maxLength-minLength,tailLengthVariation:maxTail-minTail,abdomenTravel,landmarkVerticalTravel:ranges.map(([lo,hi])=>hi-lo)},null,2));
