import {girdleLocal} from './panther-anatomy';
import {referenceMotion,referenceTail} from './panther-reference';
/** One continuous body frame drives the silhouette and all four limb sockets.
 * The spine is parameterised by rest length: it bends without telescoping the
 * abdomen, stretching the rump, or scaling the photographic cross sections. */
export type Point = readonly [number,number];
const TAU=Math.PI*2;
const ease=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

const AXIS_Y=202, SPINE_STEP=8, SPINE_COUNT=161, ANCHOR=80;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function bodyMotion(cycle:number) {
  const r=referenceMotion(cycle),lag=referenceMotion(cycle-.055);
  return {
    surge:-.18*r.ribX,
    heave:.28*r.ribY,
    pitch:.22*r.coreAngle,
    pelvisAngle:.04*r.hipAngle,
    chestAngle:.05*r.bladeAngle,
    headAngle:.45*r.headAngle,
    abdomenLag:.09*(lag.hipY-lag.ribY),
    chainAngle:.8*(lag.headAngle-r.headAngle)+.0015*(lag.neckX-r.neckX),
  };
}
/** The socket and its overlying skin share one rigid girdle transform. */
export function girdlePoint(source:Point,fore:boolean,near:boolean,frame:BodyFrame):Point {
  return frame.map(girdleLocal(source,frame.cycle,fore,near));
}
export type BodyFrame=ReturnType<typeof createBodyFrame>;
export function createBodyFrame(cycle:number) {
  const motion=bodyMotion(cycle);
  const angles=new Float64Array(SPINE_COUNT),xs=new Float64Array(SPINE_COUNT),ys=new Float64Array(SPINE_COUNT);
  for(let i=0;i<SPINE_COUNT;i++){
    const x=i*SPINE_STEP;
    const core=motion.pitch+mix(motion.pelvisAngle,motion.chestAngle,ease(460,840,x));
    angles[i]=mix(core,motion.headAngle,ease(910,1060,x));
  }
  xs[ANCHOR]=ANCHOR*SPINE_STEP+motion.surge;ys[ANCHOR]=AXIS_Y+motion.heave;
  for(let i=ANCHOR+1;i<SPINE_COUNT;i++){
    const a=(angles[i-1]+angles[i])/2;
    xs[i]=xs[i-1]+SPINE_STEP*Math.cos(a);ys[i]=ys[i-1]+SPINE_STEP*Math.sin(a);
  }
  for(let i=ANCHOR-1;i>=0;i--){
    const a=(angles[i+1]+angles[i])/2;
    xs[i]=xs[i+1]-SPINE_STEP*Math.cos(a);ys[i]=ys[i+1]-SPINE_STEP*Math.sin(a);
  }
  const map=([x,y]:Point):Point=>{
    const i=Math.max(0,Math.min(SPINE_COUNT-2,Math.floor(x/SPINE_STEP))),t=(x-i*SPINE_STEP)/SPINE_STEP;
    const a=mix(angles[i],angles[i+1],t),offset=y-AXIS_Y;
    return [mix(xs[i],xs[i+1],t)-Math.sin(a)*offset,mix(ys[i],ys[i+1],t)+Math.cos(a)*offset];
  };
  return {map,motion,cycle,reference:referenceMotion(cycle),opposite:referenceMotion(cycle+.5),tail:animateTail(cycle)};
}

const SOURCE_TAIL:readonly Point[]=[[338,213],[280,228],[218,258],[153,275],[94,260],[55,222],[48,168],[72,114],[120,62]];

type CurvePoint={x:number;y:number;nx:number;ny:number;s:number};
function sampleCurve(points:readonly Point[]):CurvePoint[] {
  const result:CurvePoint[]=[];
  for(let i=0;i<points.length-1;i++) {
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
    for(let j=0;j<16;j++) {
      const t=j/16,t2=t*t,t3=t2*t;
      const value=(k:number)=>.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3);
      result.push({x:value(0),y:value(1),nx:0,ny:0,s:0});
    }
  }
  result.push({x:points.at(-1)![0],y:points.at(-1)![1],nx:0,ny:0,s:0});
  return measureCurve(result);
}
function measureCurve(result:CurvePoint[]) {
  let length=0;
  result.forEach((p,i)=>{
    if(i)length+=Math.hypot(p.x-result[i-1].x,p.y-result[i-1].y);p.s=length;
    const a=result[Math.max(0,i-1)],b=result[Math.min(result.length-1,i+1)],n=Math.hypot(b.x-a.x,b.y-a.y);
    p.nx=-(b.y-a.y)/n;p.ny=(b.x-a.x)/n;
  });
  result.forEach(p=>p.s/=length);
  return result;
}
const sourceTail=sampleCurve(SOURCE_TAIL);
function relaxedTail(){
  const result:CurvePoint[]=[{...sourceTail[0]}];
  for(let i=1;i<sourceTail.length;i++){
    const a=sourceTail[i-1],b=sourceTail[i],length=Math.hypot(b.x-a.x,b.y-a.y);
    // Leave the attachment tangent unchanged, then relax the original curl.
    // Integrating fixed-length segments keeps the tail's original proportions.
    const angle=Math.atan2(b.y-a.y,b.x-a.x)-.10*ease(.12,.55,b.s)*(1-ease(.60,.94,b.s)),p=result[i-1];
    result.push({x:p.x+length*Math.cos(angle),y:p.y+length*Math.sin(angle),nx:0,ny:0,s:0});
  }
  return measureCurve(result);
}
const restTail=relaxedTail();
function animateTail(cycle:number){
  const result:CurvePoint[]=[{...restTail[0]}];
  for(let i=1;i<restTail.length;i++){
    const a=restTail[i-1],b=restTail[i],length=Math.hypot(b.x-a.x,b.y-a.y),p=result[i-1];
    const lag=.6*referenceTail(cycle-b.s*.18)*ease(.08,.92,b.s);
    const angle=Math.atan2(b.y-a.y,b.x-a.x)+lag;
    result.push({x:p.x+length*Math.cos(angle),y:p.y+length*Math.sin(angle),nx:0,ny:0,s:0});
  }
  return measureCurve(result);
}
export type TailBinding={u:number;offset:number;extension:number;weight:number};
export function bindTail([x,y]:Point):TailBinding {
  let best=Infinity,u=0,offset=0,extension=0;
  for(let i=0;i<sourceTail.length-1;i++) {
    const a=sourceTail[i],b=sourceTail[i+1],dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
    const px=a.x+t*dx,py=a.y+t*dy,distance=(px-x)**2+(py-y)**2;
    if(distance<best){
      best=distance;u=a.s+(b.s-a.s)*t;
      const length=Math.hypot(dx,dy);
      offset=((x-px)*-dy+(y-py)*dx)/length;
      extension=((x-px)*dx+(y-py)*dy)/length;
    }
  }
  // The hip shares the same atlas rectangle, but must not follow the tail.
  const hipBoundary=328.4-.259*x;
  const weight=(1-ease(300,370,x))*(1-ease(hipBoundary+2,hipBoundary+18,y)*ease(230,280,x));
  return {u,offset,extension,weight};
}
function tailPoint(u:number,curve:CurvePoint[]) {
  const i=curve.findIndex(p=>p.s>=u);
  if(i<=0)return curve[0];
  const a=curve[i-1],b=curve[i],t=(u-a.s)/(b.s-a.s),nx=mix(a.nx,b.nx,t),ny=mix(a.ny,b.ny,t),length=Math.hypot(nx,ny);
  return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),nx:nx/length,ny:ny/length};
}
export function poseTail(binding:TailBinding,frame:BodyFrame):Point {
  const p=tailPoint(binding.u,frame.tail);
  return girdlePoint([p.x+p.nx*binding.offset+p.ny*binding.extension,p.y+p.ny*binding.offset-p.nx*binding.extension],false,true,frame);
}

export function torsoPoint(source:Point,frame:BodyFrame):Point {
  const [x,y]=source,{motion}=frame;
  const abdomen=ease(480,590,x)*(1-ease(720,820,x))*ease(230,340,y);
  let local:Point=[x,y+abdomen*motion.abdomenLag];
  let point=frame.map(local);
  // Slide and rotate the photographic scapula itself, not just the leg below
  // it. The wide falloff joins the rib cage without inflating the shoulder.
  const shoulder=ease(640,790,x)*(1-ease(920,1035,x))*(1-ease(285,370,y));
  const pelvis=(1-ease(470,640,x))*(1-ease(285,350,y));
  if(shoulder>0){const p=girdlePoint(local,true,true,frame);point=[mix(point[0],p[0],shoulder),mix(point[1],p[1],shoulder)];}
  if(pelvis>0){const p=girdlePoint(local,false,true,frame);point=[mix(point[0],p[0],pelvis),mix(point[1],p[1],pelvis)];}
  // The skull remains rigid. Retarget its measured counter-motion through a
  // flexible neck, independently of the sliding shoulder blade.
  const head=ease(940,1070,x),anchor=frame.map([1105,175]);
  point=[point[0]+head*(1105-.45*frame.reference.neckX-anchor[0]),point[1]+head*(175+.38*frame.reference.neckY-anchor[1])];
  return point;
}

/** A separate rigid collar and suspended metal, never a deformation of fur. */
export function jewelryPoint(source:Point,frame:BodyFrame):Point {
  const anchor:Point=[990,155],world=torsoPoint(anchor,frame);
  const tangent=torsoPoint([1010,155],frame),neckAngle=Math.atan2(tangent[1]-world[1],tangent[0]-world[0]);
  const rotate=(p:Point,o:Point,a:number):Point=>[o[0]+(p[0]-o[0])*Math.cos(a)-(p[1]-o[1])*Math.sin(a),o[1]+(p[0]-o[0])*Math.sin(a)+(p[1]-o[1])*Math.cos(a)];
  // Different lag for the suspended loops and the pendant. Below each hinge
  // every point has exactly the same rotation, preserving the metal's shape.
  const swing=.075*Math.sin(TAU*frame.cycle-.65)+.018*Math.sin(2*TAU*frame.cycle-1.15);
  const pendant=.04*Math.sin(TAU*frame.cycle-1.3);
  let local=rotate(source,[993,325],pendant*ease(318,330,source[1]));
  local=rotate(local,[1000,242],swing*ease(232,252,source[1]));
  const posed=rotate(local,anchor,neckAngle);
  return [world[0]+posed[0]-anchor[0],world[1]+posed[1]-anchor[1]];
}
