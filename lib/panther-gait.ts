/** Continuous four-limb walk retargeted from the user's 80-frame side-view cycle.
 * The reference is a stylized creature: timing and gesture are retained, while
 * fixed segment lengths and contact constraints use this panther's proportions.
 */
import {createBodyFrame,girdlePoint,type BodyFrame} from './panther-body';
export type Vec = readonly [number, number];
export const STAGE_WIDTH=1254, STAGE_HEIGHT=627, GROUND=579;
export const DUTY_FACTOR=.625, STRIDE=390;
export const TRAVEL_DISTANCE=STAGE_WIDTH*.56/1.04;
export const TRAVEL_CYCLES=TRAVEL_DISTANCE/(STRIDE/DUTY_FACTOR);
export const REFERENCE_CYCLE_SECONDS=80/60;
export const clamp=(n:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
export const smooth=(lo:number,hi:number,n:number)=>{const t=clamp((n-lo)/(hi-lo));return t*t*(3-2*t);};
export const fract=(n:number)=>((n%1)+1)%1;
const distance=(a:Vec,b:Vec)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const angle=(a:Vec,b:Vec)=>Math.atan2(b[1]-a[1],b[0]-a[0]);

export type Limb={id:'farHind'|'farFore'|'nearHind'|'nearFore';fore:boolean;near:boolean;contact:number;duty:number;root:Vec;footCenter:number;source:readonly Vec[];scale:number};
// Shoulder → elbow → carpus → metacarpophalangeal joint → toe.
// The padded digits stay planted while the metacarpus articulates above them.
const FORE_SOURCE:readonly Vec[]=[[925,745],[873,925],[880,1120],[910,1173],[940,1184]];
const HIND_SOURCE:readonly Vec[]=[[335,690],[325,870],[232,1020],[226,1120],[295,1184]];
// Observed contact order: near hind, near fore, far hind, far fore. The two
// sides alternate by half of the 80-frame loop; fore follows hind by ~22 frames.
export const LIMBS:readonly Limb[]=[
 {id:'farHind',fore:false,near:false,contact:.5,duty:.675,root:[422,210],footCenter:455,source:HIND_SOURCE,scale:.84},
 {id:'farFore',fore:true,near:false,contact:.775,duty:.625,root:[876,255],footCenter:908,source:FORE_SOURCE,scale:.85},
 {id:'nearHind',fore:false,near:true,contact:0,duty:.675,root:[445,215],footCenter:478,source:HIND_SOURCE,scale:.84},
 {id:'nearFore',fore:true,near:true,contact:.275,duty:.625,root:[899,260],footCenter:931,source:FORE_SOURCE,scale:.85},
];

/** Hermite swing joins the constant ground velocity with no position/velocity
 * jump. The asymmetric lift peaks early: fold, pass, extend, softly place. */
export function footSample(limb:Limb,cycles:number){
 const phase=fract(cycles-limb.contact),swing=phase>=limb.duty;
 const u=swing?(phase-limb.duty)/(1-limb.duty):0;
 const stride=STRIDE/DUTY_FACTOR*limb.duty,slope=-(1-limb.duty)/limb.duty;
 // The reference swings forward early, then lowers/places the foot. A
 // symmetric ease left the elbow folded backwards for most of recovery.
 // This time warp keeps endpoint velocities and remains monotone.
 const v=u+.18*16*u*u*(1-u)*(1-u);
 const sweep=-2*v*v*v+3*v*v+slope*(2*v*v*v-3*v*v+v);
 const x=swing?-stride/2+stride*sweep:stride/2-STRIDE*phase/DUTY_FACTOR;
 const arch=u*u*(1-u)**3/.03456;
 return {phase,swing,u,x:limb.footCenter+x,y:GROUND-(limb.near?0:5)-(limb.fore?18:24)*arch};
}

/** Fixed branch and fixed lengths, never stretch a limb to reach the target. */
export function jointBetween(root:Vec,end:Vec,upper:number,lower:number,bend:1|-1):Vec{
 const d=distance(root,end),a=angle(root,end);
 const offset=Math.acos(clamp((upper*upper+d*d-lower*lower)/(2*upper*Math.max(d,.001)),-1,1));
 return [root[0]+upper*Math.cos(a+bend*offset),root[1]+upper*Math.sin(a+bend*offset)];
}
export type Rigid={c:number;s:number;dx:number;dy:number};
export function rigidTransform(from:Vec,to:Vec,radians:number):Rigid{
 const co=Math.cos(radians),si=Math.sin(radians),tx=to[0]-from[0]*co+from[1]*si,ty=to[1]-from[0]*si-from[1]*co;
 const c=Math.cos(radians/2),s=Math.sin(radians/2);return {c,s,dx:(tx*c+ty*s)/2,dy:(-tx*s+ty*c)/2};
}
export function blendRigid(a:Rigid,b:Rigid,weight:number):Rigid{
 const sign=a.c*b.c+a.s*b.s<0?-1:1,c=a.c*(1-weight)+b.c*weight*sign,s=a.s*(1-weight)+b.s*weight*sign,norm=Math.hypot(c,s);
 return {c:c/norm,s:s/norm,dx:(a.dx*(1-weight)+b.dx*weight*sign)/norm,dy:(a.dy*(1-weight)+b.dy*weight*sign)/norm};
}
export function transformPoint(p:Vec,q:Rigid):[number,number]{
 const co=q.c*q.c-q.s*q.s,si=2*q.c*q.s;
 return [p[0]*co-p[1]*si+2*(q.dx*q.c-q.dy*q.s),p[0]*si+p[1]*co+2*(q.dx*q.s+q.dy*q.c)];
}

export function limbPose(limb:Limb,cycles:number,body:BodyFrame=createBodyFrame(cycles)){
 const foot=footSample(limb,cycles);
 // Both sides use the observed girdle cycle, separated by half a stride.
 const root=girdlePoint(limb.root,limb.fore,limb.near,body);
 const rest=limb.source.map(p=>[p[0]*limb.scale,p[1]*limb.scale] as Vec);
 const lengths=rest.slice(1).map((p,i)=>distance(rest[i],p));
 // The entire padded paw is rigid. It stays flat while loaded, rolls about the
 // toe at push-off, folds below the wrist, and opens before the next contact.
 const push=.32;
 // Wrist flexion belongs to early recovery, then releases as the paw reaches
 // forward. Holding maximum flexion at mid-swing gave the forepaw a hooked
 // outline in front of the chest. This envelope has zero endpoint velocity.
 const wristRecovery=foot.u*foot.u*(1-foot.u)**5/((2/7)**2*(5/7)**5);
 const pawAngle=foot.swing
  ? push*(1-smooth(0,.30,foot.u))+(limb.fore?.28*wristRecovery:.38*Math.sin(Math.PI*foot.u)**2)*(1-smooth(.45,.94,foot.u))
  : push*smooth(limb.duty-.13,limb.duty,foot.phase);
 const toe:Vec=[foot.x,foot.y],last=rest.length-1;
 const vx=rest[last][0]-rest[last-1][0],vy=rest[last][1]-rest[last-1][1];
 const wrist:Vec=[toe[0]-vx*Math.cos(pawAngle)+vy*Math.sin(pawAngle),toe[1]-vx*Math.sin(pawAngle)-vy*Math.cos(pawAngle)];
 let joints:Vec[];
 if(limb.fore){
  // The metacarpus is a separate link. Its gradual flexion folds the paw
  // without pulling the entire forearm up into the shoulder.
  const metacarpalRest=angle(rest[2],rest[3]);
  // The photograph contains one padded paw, not separate toe sprites. Keep
  // its carpus-to-toe shape rigid; flexion happens at the carpus above it.
  const metacarpalAngle=metacarpalRest+pawAngle;
  const carpus:Vec=[wrist[0]-Math.cos(metacarpalAngle)*lengths[2],wrist[1]-Math.sin(metacarpalAngle)*lengths[2]];
  const elbow=jointBetween(root,carpus,lengths[0],lengths[1],1);
  joints=[root,elbow,carpus,wrist,toe];
 }else{
  // Distal hind leg extends at push-off, then folds up and forward during
  // recovery. The stifle continues pointing forward and never changes branch.
  const support=36+65*smooth(0,limb.duty,foot.phase);
  const recovery=101+(36-101)*smooth(0,.70,foot.u)+4*Math.sin(Math.PI*foot.u)**2;
  const hockAngle=(foot.swing?recovery:support)*Math.PI/180;
  const hock:Vec=[wrist[0]-Math.cos(hockAngle)*lengths[2],wrist[1]-Math.sin(hockAngle)*lengths[2]];
  const knee=jointBetween(root,hock,lengths[0],lengths[1],-1);
  joints=[root,knee,hock,wrist,toe];
 }
 const bones=rest.slice(0,-1).map((p,i)=>rigidTransform(p,joints[i],angle(joints[i],joints[i+1])-angle(p,rest[i+1])));
 return {foot,root,joints,rest,lengths,bones};
}

export function limbSkin(limb:Limb,y:number){
 const windows=limb.fore?[[925,100],[1065,65]]:[[865,100],[1010,42],[1098,42]];
 for(let j=1;j<limb.source.length-1;j++){
  const [center,feather]=windows[j-1];
  if(y<center-feather)return {a:j-1,b:j-1,weight:0};
  if(y<center+feather)return {a:j-1,b:j,weight:smooth(center-feather,center+feather,y)};
 }
 const last=limb.source.length-2;return {a:last,b:last,weight:0};
}

export type TravelState={position:number;velocity:number};
export function advanceTravel(state:TravelState,target:number,elapsed:number):TravelState{
 let {position,velocity}=state;const steps=Math.max(1,Math.ceil(elapsed*120)),dt=elapsed/steps;
 for(let i=0;i<steps;i++){
  velocity=clamp(velocity+clamp(64*(target-position)-16*velocity,-1.4,1.4)*dt,-1/3,1/3);position+=velocity*dt;
  if(position<0||position>1){position=clamp(position);velocity=0;}
 }
 return Math.abs(position-target)<.00001&&Math.abs(velocity)<.0001?{position:target,velocity:0}:{position,velocity};
}
