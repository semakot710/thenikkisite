export type Point = [number, number];
export const RIG_WIDTH=1254, RIG_HEIGHT=627;
export const STRIDE=320, STANCE=.64;
// The planted paw cancels world travel, holding its place on the tiles.
export const TRAVEL_CYCLES=(RIG_WIDTH*.56/1.04)/(STRIDE/STANCE);
const TAU=Math.PI*2;
export type Leg={hip:Point;knee:Point;ankle:Point;center:Point;phase:number;fore:boolean};
// Contacts: near hind -> near fore (+20%) -> far hind (+50%) -> far fore (+70%).
export const legs:Leg[]=[
 {hip:[402,278],knee:[291,455],ankle:[310,557],center:[450,292],phase:.5,fore:false},
 {hip:[480,265],knee:[443,470],ankle:[486,558],center:[465,292],phase:0,fore:false},
 {hip:[800,280],knee:[764,434],ankle:[775,556],center:[845,304],phase:.3,fore:true},
 {hip:[870,272],knee:[882,435],ankle:[950,556],center:[860,304],phase:.8,fore:true},
];
export const clamp=(v:number,min=0,max=1)=>Math.max(min,Math.min(max,v));
export const smooth=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const length=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const angle=(a:Point,b:Point)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const gauss=(v:number,center:number,radius:number)=>Math.exp(-(((v-center)/radius)**2));
export const gaitPhase=(leg:Leg,cycles:number)=>((cycles+leg.phase)%1+1)%1;
export function footTarget(leg:Leg,cycles:number):Point{
 const phase=gaitPhase(leg,cycles);let x:number,lift=0;
 if(phase<STANCE)x=STRIDE/2-STRIDE*phase/STANCE;
 else{
  const t=(phase-STANCE)/(1-STANCE),slope=-(1-STANCE)/STANCE;
  const travel=(-2*t*t*t+3*t*t)+slope*(2*t*t*t-3*t*t+t);
  x=-STRIDE/2+STRIDE*travel;lift=(leg.fore?56:62)*Math.sin(Math.PI*t)**2;
 }
 return [leg.center[0]+x,leg.ankle[1]-lift];
}
export function bodyOffset(x:number,y:number,cycles:number):Point{
 const phase=cycles*TAU,bob=3.2*Math.cos(phase*2-.35);
 const hip=gauss(x,465,125)*gauss(y,280,150),shoulder=gauss(x,850,110)*gauss(y,275,145),head=smooth(950,1110,x);
 return [4*Math.sin(phase-.5)*hip+10*Math.sin(phase+1.2)*shoulder,
  bob*(1-.72*head)+3*Math.sin(phase)*hip-6*Math.cos(phase+1.2)*shoulder];
}
/** Soft IK avoids the singular snap at full extension. */
export function solveLeg(leg:Leg,target:Point,hip:Point){
 const restUpper=length(leg.hip,leg.knee),restLower=length(leg.knee,leg.ankle),distance=length(hip,target),reach=restUpper+restLower;
 const extension=6*Math.log1p(Math.exp((distance-reach+9)/6)),stretch=(reach+extension)/reach;
 const upper=restUpper*stretch,lower=restLower*stretch,direction=angle(hip,target);
 const bend=Math.acos(clamp((upper*upper+distance*distance-lower*lower)/(2*upper*distance),-1,1));
 const knee:Point=[hip[0]+Math.cos(direction+bend)*upper,hip[1]+Math.sin(direction+bend)*upper];
 return {knee,ankle:target};
}
export function legPose(leg:Leg,cycles:number){
 const foot=footTarget(leg,cycles),phase=gaitPhase(leg,cycles),offset=bodyOffset(...leg.center,cycles);
 const excursion=(foot[0]-leg.center[0])/(STRIDE/2);
 const hip:Point=[leg.center[0]+offset[0]+excursion*(leg.fore?24:5),leg.center[1]+offset[1]];
 const {knee,ankle}=solveLeg(leg,foot,hip),swing=phase>=STANCE?(phase-STANCE)/(1-STANCE):0;
 return {hip,knee,ankle,upperAngle:angle(hip,knee)-angle(leg.hip,leg.knee),lowerAngle:angle(knee,ankle)-angle(leg.knee,leg.ankle),pawAngle:.3*Math.sin(Math.PI*swing)**2};
}
function rotate(point:Point,source:Point,target:Point,radians:number):Point{
 const x=point[0]-source[0],y=point[1]-source[1],c=Math.cos(radians),s=Math.sin(radians);
 return [target[0]+x*c-y*s,target[1]+x*s+y*c];
}
export type SkinPoint={point:Point;layer:number;mask:number};
// Independent meshes let the limbs pass each other. The torso covers the feathered roots.
export function skinPoint(x:number,y:number,layer=4):SkinPoint{
 const hindBoundary=y<470?425-55*clamp((y-330)/140):370+30*clamp((y-470)/110);
 const foreBoundary=828+44*clamp((y-420)/160);
 const tailBlock=Math.max(smooth(263,287,x),smooth(340,370,y));
 const hindSide=(1-smooth(540,565,x))*tailBlock,foreSide=smooth(704,728,x);
 const hindNear=smooth(hindBoundary-4,hindBoundary+4,x),foreNear=smooth(foreBoundary-4,foreBoundary+4,x);
 const start=smooth(302,354,y);
 const masks=[start*hindSide*(1-hindNear),start*hindSide*hindNear,start*foreSide*(1-foreNear),start*foreSide*foreNear];
 const edge=348+42*gauss(x,465,105)+36*gauss(x,845,95);
 const torso=1-smooth(edge-12,edge+15,y),tail=(1-smooth(330,365,x))*(1-smooth(333,353,y));
 return {point:[x,y],layer,mask:layer===4?Math.max(torso,tail):masks[layer]};
}
export function deformPoint(skin:SkinPoint,poses:ReturnType<typeof legPose>[],cycles:number):Point{
 const [x,y]=skin.point;
 if(skin.layer<4){
  const leg=legs[skin.layer],pose=poses[skin.layer];
  const upper=rotate(skin.point,leg.hip,pose.hip,pose.upperAngle),lower=rotate(skin.point,leg.knee,pose.knee,pose.lowerAngle),paw=rotate(skin.point,leg.ankle,pose.ankle,pose.pawAngle);
  const bend=smooth(leg.knee[1]-38,leg.knee[1]+38,y),sole=smooth(leg.ankle[1]-24,leg.ankle[1]+4,y);
  return [(upper[0]*(1-bend)+lower[0]*bend)*(1-sole)+paw[0]*sole,(upper[1]*(1-bend)+lower[1]*bend)*(1-sole)+paw[1]*sole];
 }
 const offset=bodyOffset(x,y,cycles),point:Point=[x+offset[0],y+offset[1]];
 const head=smooth(962,1050,x);
 if(head>0){const turned=rotate(point,[972,250],[972,250],.012*Math.sin(cycles*TAU-.7));point[0]+=(turned[0]-point[0])*head;point[1]+=(turned[1]-point[1])*head;}
 const tail=(1-smooth(310,375,x))*(1-smooth(335,365,y));
 if(tail>0){
  const t=clamp((375-x)/330),phase=cycles*TAU*.5,lowered=rotate(point,[375,260],[375,260],-.7);
  point[0]+=(lowered[0]-point[0]+Math.sin(phase-t*2.2)*12*t*t)*tail;
  point[1]+=(lowered[1]-point[1]+Math.sin(phase-t*2.6)*23*t*t)*tail;
 }
 return point;
}
export type TravelState={position:number;velocity:number};
export function advanceTravel(state:TravelState,target:number,elapsed:number):TravelState{
 let {position,velocity}=state;const steps=Math.max(1,Math.ceil(elapsed/(1/120))),dt=elapsed/steps;
 for(let i=0;i<steps;i++){
  const acceleration=clamp(64*(target-position)-16*velocity,-1.6,1.6);velocity=clamp(velocity+acceleration*dt,-.48,.48);position+=velocity*dt;
  if(position<0||position>1){position=clamp(position);velocity=0;}
 }
 if(Math.abs(position-target)<.00001&&Math.abs(velocity)<.0001)return {position:target,velocity:0};
 return {position,velocity};
}
