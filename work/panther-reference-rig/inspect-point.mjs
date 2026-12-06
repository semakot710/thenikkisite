import {createWalkMesh} from '../../lib/panther-walk.ts';
import {TRAVEL_CYCLES} from '../../lib/panther-gait.ts';
const m=createWalkMesh(),p=m.pose((.3+.94)%1/TRAVEL_CYCLES);
for(const target of [[295,284],[303,275],[310,270],[335,264],[360,274]]){
const hits=[];
for(let i=0;i<m.indices.length;i+=3){
 const [a,b,c]=Array.from(m.indices.slice(i,i+3)),[x,y]=target;
 const ax=p[2*a],ay=p[2*a+1],bx=p[2*b],by=p[2*b+1],cx=p[2*c],cy=p[2*c+1];
 const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(!den)continue;
 const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den,w=1-u-v;
 if(u>=0&&v>=0&&w>=0)hits.push({layer:Math.floor(a/4365),x:1254*(u*m.uvs[2*a]+v*m.uvs[2*b]+w*m.uvs[2*c]),y:1254*(u*m.uvs[2*a+1]+v*m.uvs[2*b+1]+w*m.uvs[2*c+1])-105,mask:u*m.masks[a]+v*m.masks[b]+w*m.masks[c]});
}console.log(target,hits);
}
