import {type Vec,type Limb} from './panther-gait';
type Piece={a:Vec;b:Vec;c?:Vec;q?:number[]};
export type SkinBinding={piece:number;t:number;offset:number};
const length=(a:Vec,b:Vec)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const along=(a:Vec,b:Vec,d:number):Vec=>{const n=length(a,b);return [a[0]+(b[0]-a[0])*d/n,a[1]+(b[1]-a[1])*d/n];};
/** Rounded anatomical centerline. Each joint has an explicit bending region,
 * with identical material coordinates in the rest and animated curves. */
export function skinCurve(points:readonly Vec[],limb:Limb,scale=1):Piece[]{
 const cuts=limb.fore?[0,88,36,15,0]:[0,70,57,30,0];
 // Reserve each bending region along the bone without overlapping its
 // neighbour. Broad elbow/stifle arcs keep the inside fur from folding over.
 const actual=cuts.map(c=>c*scale);
 for(let j=0;j<points.length-1;j++){
  const available=length(points[j],points[j+1])*.96,sum=actual[j]+actual[j+1];
  if(sum>available){const factor=available/sum;actual[j]*=factor;actual[j+1]*=factor;}
 }
 const pieces:Piece[]=[];let start=along(points[0],points[1],-220*scale);
 for(let j=1;j<points.length-1;j++){
  const cut=actual[j];
  const a=along(points[j],points[j-1],cut),b=along(points[j],points[j+1],cut);
  pieces.push({a:start,b:a});
  const joint=points[j],q:number[]=[];
  for(let i=0;i<2;i++){const v0=2*(joint[i]-a[i]),v1=2*(b[i]-joint[i]),d=b[i]-a[i];q.push(a[i],v0,10*d-6*v0-4*v1,-15*d+8*v0+7*v1,6*d-3*v0-3*v1);}
  pieces.push({a,b:joint,c:b,q});start=b;
 }
 const last=points.length-1;
 pieces.push({a:start,b:along(points[last],points[last-1],-140*scale)});
 return pieces;
}
function sample(piece:Piece,t:number){
 const {a,b,c}=piece;
 if(!c){const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1;return {x:a[0]+dx*t,y:a[1]+dy*t,nx:-dy/n,ny:dx/n,curvature:0};}
 // C2 quintic joins have zero curvature at the straight-bone boundaries.
 // This permits a smooth inner-fold limit without seams between skin pieces.
 const q=piece.q!;
 const x=q[0]+t*(q[1]+t*t*(q[2]+t*(q[3]+t*q[4]))),y=q[5]+t*(q[6]+t*t*(q[7]+t*(q[8]+t*q[9])));
 const dx=q[1]+t*t*(3*q[2]+t*(4*q[3]+t*5*q[4])),dy=q[6]+t*t*(3*q[7]+t*(4*q[8]+t*5*q[9]));
 const ddx=t*(6*q[2]+t*(12*q[3]+t*20*q[4])),ddy=t*(6*q[7]+t*(12*q[8]+t*20*q[9])),n=Math.hypot(dx,dy)||1;
 return {x,y,nx:-dy/n,ny:dx/n,curvature:(dx*ddy-dy*ddx)/(n*n*n)};
}
export function bindSkin(point:Vec,curve:Piece[]):SkinBinding{
 let best=Infinity,result:SkinBinding={piece:0,t:0,offset:0};
 for(let i=0;i<curve.length;i++){
  const p=curve[i];let t:number;
  if(!p.c){const dx=p.b[0]-p.a[0],dy=p.b[1]-p.a[1];t=Math.max(0,Math.min(1,((point[0]-p.a[0])*dx+(point[1]-p.a[1])*dy)/(dx*dx+dy*dy)));}
  else{
   let lo=0,hi=1;
   for(let k=0;k<18;k++){const u=lo+(hi-lo)/3,v=hi-(hi-lo)/3,a=sample(p,u),b=sample(p,v);
    const da=(a.x-point[0])**2+(a.y-point[1])**2,db=(b.x-point[0])**2+(b.y-point[1])**2;
    if(da<db)hi=v;else lo=u;
   }t=(lo+hi)/2;
  }
  const q=sample(p,t),d=(q.x-point[0])**2+(q.y-point[1])**2;
  if(d<best){best=d;result={piece:i,t,offset:(point[0]-q.x)*q.nx+(point[1]-q.y)*q.ny};}
 }
 return result;
}
export function deformSkin(binding:SkinBinding,curve:Piece[],scale:number):Vec{
 const p=sample(curve[binding.piece],binding.t);let offset=binding.offset*scale;
 // A thick joint cannot keep extending through the centre of its bend.
 // Compress only the inner crease, smoothly, before its Jacobian reaches zero;
 // straight limbs and the outside silhouette keep their original width.
 const bend=p.curvature*offset;
 if(bend>.4)offset=(.4+(bend-.4)/(1+(bend-.4)/.4))/p.curvature;
 return [p.x+p.nx*offset,p.y+p.ny*offset];
}

/** Forward UV mapping avoids the ambiguous nearest-point inverse at a crease. */
export function restSkinPoint(binding:SkinBinding,curve:Piece[]):Vec {
 const p=sample(curve[binding.piece],binding.t);
 return [p.x+p.nx*binding.offset,p.y+p.ny*binding.offset];
}
