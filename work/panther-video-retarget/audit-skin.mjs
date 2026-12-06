import sharp from 'sharp';
import {LIMBS,limbPose,GROUND} from '../../lib/panther-gait.ts';
import {skinCurve,bindSkin,deformSkin} from '../../lib/panther-skin.ts';
const {data,info}=await sharp('public/panther/articulated-v3/parts.webp').raw().toBuffer({resolveWithObject:true});
for(const limb of LIMBS.filter(l=>l.near)){
 const rest=skinCurve(limb.source,limb),points=[];
 for(let y=810;y<1184;y+=5)for(let x=limb.fore?810:175;x<(limb.fore?1048:482);x+=5){
  if(data[((y+2)*info.width+x+2)*4+3]<220)continue;
  points.push({x,y,b:[bindSkin([x,y],rest),bindSkin([x+5,y],rest),bindSkin([x,y+5],rest)]});
 }
 let min=Infinity,folds=0,ground=[Infinity,-Infinity],worst;
 for(let i=0;i<240;i++){
  const pose=limbPose(limb,i/240+limb.contact),curve=skinCurve(pose.joints,limb,limb.scale);let lowest=-Infinity;
  for(const p of points){const [a,b,c]=p.b.map(b=>deformSkin(b,curve,limb.scale));if(p.y>1130)lowest=Math.max(lowest,a[1]);if((a[1]+b[1]+c[1])/3<355)continue;
   const ratio=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/(25*limb.scale**2);
   if(ratio<min){min=ratio;worst={phase:i/240,x:p.x,y:p.y};}if(ratio<=0)folds++;
  }
  if(i/240<limb.duty)ground=[Math.min(ground[0],lowest-GROUND),Math.max(ground[1],lowest-GROUND)];
 }
 console.log(limb.id,{min,folds,ground,worst});
}
