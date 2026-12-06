import sharp from 'sharp';
import {LIMBS,limbPose,limbSkin,blendRigid,transformPoint} from '../../lib/panther-gait.ts';
const {data,info}=await sharp('public/panther/articulated-v3/parts.webp').raw().toBuffer({resolveWithObject:true});
for(const limb of LIMBS) {
 let n=0,worst={area:Infinity}, bins={};
 for(let i=0;i<240;i++){
 const pose=limbPose(limb,i/240);
 const point=(x,y)=>{const w=limbSkin(limb,y);return transformPoint([x*limb.scale,y*limb.scale],blendRigid(pose.bones[w.a],pose.bones[w.b],w.weight));};
 for(let y=800;y<1184;y+=5)for(let x=limb.fore?810:175;x<(limb.fore?1048:482);x+=5){
 if(data[((y+2)*info.width+x+2)*4+3]<200)continue;
 const a=point(x,y),b=point(x+5,y),c=point(x,y+5);
 if((a[1]+b[1]+c[1])/3<355)continue;
 const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 if(area<0){n++;const bin=Math.floor(y/25)*25;bins[bin]=(bins[bin]||0)+1;}
 if(area<worst.area)worst={area,x,y,phase:i/240,joints:pose.joints};
 }
 }
 console.log(limb.id,{n,bins,worst});
}
