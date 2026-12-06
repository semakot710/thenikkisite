import {Vector3,Quaternion} from './three-runtime.js';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*t*(10+t*(-15+6*t));
export const STRIDE=.46,STANCE=.66;
export function footTrajectory(cycle,offset,center){
 const p=((cycle-offset)%1+1)%1,front=STRIDE*STANCE/2;
 if(p<STANCE)return {z:center+front-STRIDE*p,y:0,p,stance:true};
 const s=(p-STANCE)/(1-STANCE),e=smooth(s);
 // Zero acceleration at both ends; a low arc clears the floor during swing.
 return {z:center-front+STRIDE*STANCE*e,y:.075*Math.sin(Math.PI*s)**2,p,stance:false};
}
function twoJoint(a,c,l1,l2,bend){
 const delta=c.clone().sub(a),distance=clamp(delta.length(),Math.abs(l1-l2)+.00001,l1+l2-.00001),dir=delta.normalize();
 const along=(l1*l1-l2*l2+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 // Sagittal-plane pole: fore elbows point back, hind knees point forward.
 const pole=new Vector3(0,-dir.z,dir.y).multiplyScalar(bend);
 return a.clone().addScaledVector(dir,along).addScaledVector(pole,height);
}
export function createGait(root){
 root.updateMatrixWorld(true);
 const bones={};root.traverse(o=>{if(o.isBone)bones[o.name]=o});
 const bind=new Map(Object.values(bones).map(b=>[b,{position:b.position.clone(),quaternion:b.quaternion.clone(),world:b.getWorldPosition(new Vector3())}]));
 const legs=[['Front','L',.25],['Front','R',.75],['Hind','L',0],['Hind','R',.5]].map(([type,side,offset])=>{
  const chain=['Upper','Lower','Pastern','Paw'].map(s=>bones[`${type}_${s}_${side}`]);
  const points=chain.map(b=>bind.get(b).world),lengths=points.slice(0,3).map((v,i)=>v.distanceTo(points[i+1]));
  // A separate paw is kept rigid, including the toe geometry.
  return {type,side,offset,chain,points,lengths,center:points[0].z+(type==='Front'?.05:-.18),floor:points[3].y};
 });
 const worldRotation=new Quaternion(),axis=new Vector3(1,0,0);
 function orient(b,child,target){
  const origin=b.getWorldPosition(new Vector3()),direction=target.clone().sub(origin).normalize();
  b.parent.getWorldQuaternion(worldRotation);direction.applyQuaternion(worldRotation.invert());
  b.quaternion.setFromUnitVectors(child.position.clone().normalize(),direction);b.updateMatrixWorld(true);
 }
 function apply(cycle){
  for(const [b,rest]of bind){b.position.copy(rest.position);b.quaternion.copy(rest.quaternion)}
  const t=TAU*cycle,hips=bones.Hips,chest=bones.Chest,spine=bones.Spine;
  hips.position.y+=.007*Math.cos(2*t+.4);hips.position.x+=.008*Math.sin(t+.15);
  hips.quaternion.setFromEuler({isEuler:true,_x:.013*Math.sin(t),_y:.008*Math.sin(t),_z:.016*Math.sin(t+.7),_order:'XYZ'});
  spine.quaternion.setFromAxisAngle(axis,.014*Math.sin(t+.8));
  chest.quaternion.setFromAxisAngle(axis,-.018*Math.sin(t+.4));
  bones.Neck1.quaternion.setFromAxisAngle(axis,.012*Math.sin(t-.45));
  bones.Neck2.quaternion.setFromAxisAngle(axis,-.01*Math.sin(t-.1));
  bones.Head.quaternion.setFromAxisAngle(axis,.018*Math.sin(t-.7));
  root.updateMatrixWorld(true);
  const contacts=[];
  for(const leg of legs){
   const {chain,points,lengths,type,offset}=leg;
   const phase=TAU*(cycle-offset);
   // The scapula glides over the ribcage; it is not a frozen shoulder pivot.
   if(type==='Front'){
    const blade=bones[`Scapula_${leg.side}`]||chain[0];
    blade.position.z+=.027*Math.sin(phase-.45);
    blade.position.y+=.014*Math.cos(phase-.45);
    blade.quaternion.setFromAxisAngle(axis,.028*Math.sin(phase-.45));
   }
   root.updateMatrixWorld(true);
   const f=footTrajectory(cycle,offset,leg.center),a=chain[0].getWorldPosition(new Vector3());
   const ankle=new Vector3(points[3].x,leg.floor+f.y,f.z);
   const swing=f.stance?0:Math.sin(Math.PI*(f.p-STANCE)/(1-STANCE));
   let lower;
   if(type==='Front'){
    // Wrist remains above the pads; toes lift by rotating as one rigid part.
    const pasternAngle=-.36+.26*swing;
    lower=ankle.clone().add(new Vector3(0,Math.cos(pasternAngle)*lengths[2],Math.sin(pasternAngle)*lengths[2]));
   }else{
    // The raised hock stays behind the toes and is separate from the knee.
    const pasternAngle=-.38-.20*swing;
    lower=ankle.clone().add(new Vector3(0,Math.cos(pasternAngle)*lengths[2],Math.sin(pasternAngle)*lengths[2]));
   }
   const mid=twoJoint(a,lower,lengths[0],lengths[1],type==='Front'?1:-1);
   orient(chain[0],chain[1],mid);orient(chain[1],chain[2],lower);orient(chain[2],chain[3],ankle);
   chain[3].parent.getWorldQuaternion(worldRotation);
   chain[3].quaternion.copy(worldRotation).invert().multiply(new Quaternion().setFromAxisAngle(axis,-.2*swing));
   root.updateMatrixWorld(true);contacts.push({position:chain[3].getWorldPosition(new Vector3()),stance:f.stance});
  }
  const tails=Object.keys(bones).filter(n=>n.startsWith('Sculpture_Tail_')).sort();
  for(let i=0;i<tails.length;i++){
   const b=bones[tails[i]],u=i/(tails.length-1);
   // Small delayed rotations distribute the tail's swaying over its length.
   b.quaternion.setFromAxisAngle(new Vector3(0,1,0),.008*Math.sin(t-1.8*u-.9));
   b.quaternion.multiply(new Quaternion().setFromAxisAngle(axis,.0035*Math.sin(t-2.1*u+.2)));
  }
  root.updateMatrixWorld(true);
  return contacts;
 }
 return {apply,legs,bind,bones,reset(){for(const[b,r]of bind){b.position.copy(r.position);b.quaternion.copy(r.quaternion)}root.updateMatrixWorld(true)}};
}
