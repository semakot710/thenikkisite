import sharp from 'sharp';
import {LIMBS,limbPose,limbSkin,blendRigid,transformPoint,GROUND} from '../../lib/panther-gait.ts';
const {data,info}=await sharp('public/panther/articulated-v3/parts.webp').raw().toBuffer({resolveWithObject:true});
for(const limb of LIMBS.filter(l=>l.near)){
 let penetration=[Infinity,-Infinity],minRatio=Infinity,where;
 for(let i=0;i<240;i++){
  const phase=i/240,pose=limbPose(limb,phase+limb.contact);
  const point=(x,y)=>{const w=limbSkin(limb,y);return transformPoint([x*limb.scale,y*limb.scale],blendRigid(pose.bones[w.a],pose.bones[w.b],w.weight));};
  let lowest=-Infinity;
  for(let y=800;y<1192;y+=3)for(let x=limb.fore?810:175;x<(limb.fore?1048:482);x+=3){
   if(data[((y+1)*info.width+x+1)*4+3]<220)continue;
   const a=point(x,y),b=point(x+3,y),c=point(x,y+3);
   if(y>1130)lowest=Math.max(lowest,a[1]);
   if((a[1]+b[1]+c[1])/3<355)continue;
   const ratio=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/(9*limb.scale**2);
   if(ratio<minRatio){minRatio=ratio;where={phase,x,y};}
  }
  if(phase<limb.duty){const depth=lowest-GROUND;penetration=[Math.min(penetration[0],depth),Math.max(penetration[1],depth)];}
 }
 console.log(JSON.stringify({limb:limb.id,stanceLowestPixelRelativeToGround:penetration,minLocalAreaRatio:minRatio,where}));
}
