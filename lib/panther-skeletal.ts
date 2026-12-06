/** Articulated bronze sculpture. Geometry is authored for the selected left
 * profile; fixed-length bones and a rigid padded foot preserve the carving. */
export type Vec = readonly [number, number];
type Rigid = {c:number;s:number;dx:number;dy:number};
const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const fract=(v:number)=>((v%1)+1)%1;
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
function rigidTransform(from:Vec,to:Vec,angle:number):Rigid{
 const c=Math.cos(angle/2),s=Math.sin(angle/2),co=Math.cos(angle),si=Math.sin(angle);
 const x=to[0]-from[0]*co+from[1]*si,y=to[1]-from[0]*si-from[1]*co;
 return {c,s,dx:(x*c+y*s)/2,dy:(-x*s+y*c)/2};
}
function blendRigid(a:Rigid,b:Rigid,t:number):Rigid{
 const sign=a.c*b.c+a.s*b.s<0?-1:1,c=a.c*(1-t)+b.c*t*sign,s=a.s*(1-t)+b.s*t*sign,n=Math.hypot(c,s);
 return {c:c/n,s:s/n,dx:(a.dx*(1-t)+b.dx*t*sign)/n,dy:(a.dy*(1-t)+b.dy*t*sign)/n};
}
function transformPoint(p:Vec,q:Rigid):Vec{
 const co=q.c*q.c-q.s*q.s,si=2*q.c*q.s;
 return [p[0]*co-p[1]*si+2*(q.dx*q.c-q.dy*q.s),p[0]*si+p[1]*co+2*(q.dx*q.s+q.dy*q.c)];
}
function jointBetween(root:Vec,end:Vec,a:number,b:number,bend:number):Vec{
 const d=Math.hypot(end[0]-root[0],end[1]-root[1]);
 const theta=Math.atan2(end[1]-root[1],end[0]-root[0])+bend*Math.acos(clamp((a*a+d*d-b*b)/(2*a*Math.max(d,.001)),-1,1));
 return [root[0]+a*Math.cos(theta),root[1]+a*Math.sin(theta)];
}

export const SCULPTURE_IMAGE='/panther/sculpture/parts-necklace-v2.webp';
export const GROUND=576,STRIDE=250,DUTY=.64;
export const TRAVEL_CYCLES=(1254*.56/1.04)/(STRIDE/DUTY);
const TAU=Math.PI*2;
const distance=(a:Vec,b:Vec)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const angle=(a:Vec,b:Vec)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const FORE:readonly Vec[]=[[335,730],[340,900],[280,1080],[225,1162]];
const HIND:readonly Vec[]=[[845,735],[790,880],[925,990],[875,1100],[825,1162]];
export type SculptureLimb={fore:boolean;near:boolean;contact:number;root:Vec;center:number;scale:number;source:readonly Vec[]};
export const LIMBS:readonly SculptureLimb[]=[
 {fore:false,near:false,contact:.5,root:[811,270],center:812,scale:.74,source:HIND},
 {fore:true,near:false,contact:.75,root:[384,276],center:365,scale:.82,source:FORE},
 {fore:false,near:true,contact:0,root:[824,274],center:825,scale:.74,source:HIND},
 {fore:true,near:true,contact:.25,root:[397,280],center:378,scale:.82,source:FORE},
];

export function sculptureFoot(limb:SculptureLimb,cycle:number){
 const phase=fract(cycle-limb.contact),swing=phase>=DUTY,u=swing?(phase-DUTY)/(1-DUTY):0;
 // Match position and velocity at lift-off and touchdown. Travel goes left,
 // so a weight-bearing paw moves right relative to the body.
 const m=-(1-DUTY)/DUTY,sweep=-2*u*u*u+3*u*u+m*(2*u*u*u-3*u*u+u);
 const x=limb.center+(swing?STRIDE/2-STRIDE*sweep:-STRIDE/2+STRIDE*phase/DUTY);
 const lift=(limb.fore?36:42)*Math.sin(Math.PI*u)**2;
 return {x,y:GROUND-(limb.near?0:5)-lift,phase,swing,u};
}

export function sculptureBody(p:Vec,cycle:number):[number,number]{
 const [x,y]=p;
 const pitch=.006*Math.sin(TAU*cycle),heave=2.8*Math.cos(TAU*cycle*2+.4);
 const shoulder=8*Math.sin(TAU*(cycle-.25));
 const pelvis=2.5*Math.sin(TAU*cycle+.4);
 let px=x,py=185+(y-155)*.82;
 // Soft tissue follows the girdles; the core retains its length and volume.
 const chest=(1-smooth(410,610,x))*smooth(200,350,x);
 const hip=smooth(650,800,x)*(1-smooth(920,1000,x));
 py+=shoulder*chest+pelvis*hip;px+=4*Math.sin(TAU*(cycle-.35))*chest;
 const head=1-smooth(230,360,x);
 const nod=.012*Math.sin(TAU*cycle-.6);
 py+=head*(-heave*.7-(x-620)*Math.sin(pitch)*.6+(x-245)*Math.sin(nod));
 const dx=px-620,dy=py-300;
 return [620+dx*Math.cos(pitch)-dy*Math.sin(pitch),300+dx*Math.sin(pitch)+dy*Math.cos(pitch)+heave];
}

export function sculpturePose(limb:SculptureLimb,cycle:number){
 const foot=sculptureFoot(limb,cycle),p=fract(cycle-limb.contact);
 const base=sculptureBody([limb.root[0],155+(limb.root[1]-185)/.82],cycle);
 // Scapula glides along the rib cage; pelvis makes a smaller counter-motion.
 const glide=(limb.fore?8:3)*Math.sin(TAU*(p-.1));
 const root:Vec=[base[0]+glide,base[1]];
 const rest=limb.source.map(p=>[p[0]*limb.scale,p[1]*limb.scale] as Vec);
 const lengths=rest.slice(1).map((p,i)=>distance(rest[i],p));
 const toe:Vec=[foot.x,foot.y];
 // The whole pad is rigid and flat during support, lifting only in swing.
 const toeRoll=foot.swing?-.28*Math.sin(Math.PI*foot.u)**2:0;
 const i=rest.length-1,dx=rest[i][0]-rest[i-1][0],dy=rest[i][1]-rest[i-1][1];
 const ankle:Vec=[toe[0]-dx*Math.cos(toeRoll)+dy*Math.sin(toeRoll),toe[1]-dx*Math.sin(toeRoll)-dy*Math.cos(toeRoll)];
 let joints:Vec[];
 if(limb.fore){
  const elbow=jointBetween(root,ankle,lengths[0],lengths[1],-1);
  joints=[root,elbow,ankle,toe];
 }else{
  const support=116-38*smooth(0,DUTY,p);
  const recovery=78+38*smooth(0,.85,foot.u);
  const a=(foot.swing?recovery:support)*Math.PI/180;
  const hock:Vec=[ankle[0]-Math.cos(a)*lengths[2],ankle[1]-Math.sin(a)*lengths[2]];
  const knee=jointBetween(root,hock,lengths[0],lengths[1],1);
  joints=[root,knee,hock,ankle,toe];
 }
 const bones=rest.slice(0,-1).map((p,i)=>rigidTransform(p,joints[i],angle(joints[i],joints[i+1])-angle(p,rest[i+1])));
 return {foot,root,rest,joints,bones,lengths};
}

// A continuous tail chain preserves segment lengths and the thickness of the
// curled tip. The delayed angular wave changes its curve, not its scale.
const TAIL_KEYS:readonly Vec[]=[[900,268],[965,285],[1030,310],[1092,343],[1139,391],[1171,440],[1172,482],[1148,501],[1117,496],[1104,475],[1105,456]];
const restPoint=(p:Vec):Vec=>[p[0],185+(p[1]-155)*.82];
const TAIL:Vec[]=[];
for(let i=0;i<TAIL_KEYS.length-1;i++)for(let j=0;j<10;j++){
 const a=TAIL_KEYS[Math.max(0,i-1)],b=TAIL_KEYS[i],c=TAIL_KEYS[i+1],d=TAIL_KEYS[Math.min(TAIL_KEYS.length-1,i+2)],t=j/10;
 const p=[0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t)) as [number,number];TAIL.push(restPoint(p));
}
TAIL.push(restPoint(TAIL_KEYS[TAIL_KEYS.length-1]));
type TailBind={segment:number;t:number;normal:number;tangent:number;weight:number};
function bindTail(p:Vec):TailBind|undefined{
 const weight=smooth(910,980,p[0])*smooth(245,275,p[1]);if(weight===0)return;
 const point=restPoint(p);let closest=Infinity,result:TailBind|undefined;
 for(let i=0;i<TAIL.length-1;i++){const a=TAIL[i],b=TAIL[i+1],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),t=clamp(((point[0]-a[0])*dx+(point[1]-a[1])*dy)/(len*len)),x=a[0]+dx*t,y=a[1]+dy*t,ds=(point[0]-x)**2+(point[1]-y)**2;if(ds<closest){closest=ds;result={segment:i,t,normal:((point[1]-y)*dx-(point[0]-x)*dy)/len,tangent:((point[0]-x)*dx+(point[1]-y)*dy)/len,weight};}}
 return result;
}
export function sculptureTail(cycle:number){
 const points:Vec[]=[sculptureBody(TAIL_KEYS[0],cycle)],pitch=.006*Math.sin(TAU*cycle);
 for(let i=1;i<TAIL.length;i++){const u=i/(TAIL.length-1),a=TAIL[i-1],b=TAIL[i],len=distance(a,b),theta=angle(a,b)+pitch+.045*Math.sin(TAU*cycle-.7-u*.65)*smooth(0,.7,u),last=points[i-1];points.push([last[0]+len*Math.cos(theta),last[1]+len*Math.sin(theta)]);}
 return points;
}
type Vertex={p:Vec;limb:number;tail?:TailBind};
const BACK:readonly Vec[]=[[200,162],[300,183],[380,181],[480,181],[600,171],[700,181],[800,206],[900,232],[980,265],[1100,350]];
function backAt(x:number,cycle:number){
 for(let i=0;i<BACK.length-1;i++){const a=BACK[i],b=BACK[i+1];if(x<=b[0]){const u=clamp((x-a[0])/(b[0]-a[0]));return sculptureBody([x,a[1]+(b[1]-a[1])*u],cycle)[1];}}
 return sculptureBody(BACK[BACK.length-1],cycle)[1];
}
export function createSculptureMesh(){
 const vertices:Vertex[]=[],uvs:number[]=[],masks:number[]=[],shades:number[]=[],indices:number[]=[],kinds:number[]=[];
 const grid=(rect:number[],cols:number,rows:number,limb:number)=>{
  const start=vertices.length,l=limb<0?null:LIMBS[limb];
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
   const x=rect[0]+rect[2]*c/cols,y=rect[1]+rect[3]*r/rows;
   vertices.push({p:[x,y],limb,tail:limb<0?bindTail([x,y]):undefined});uvs.push(x/1254,y/1254);kinds.push(limb<0?1:0);
   let alpha=1;
   if(l){
    // Fade only the hidden attachment. The visible limb remains connected.
    alpha*=1-smooth(rect[1]+rect[3]-3,rect[1]+rect[3],y);
    alpha*=smooth(l.fore?690:650,l.fore?795:750,y);
   }
   masks.push(alpha);shades.push(l&&!l.near?.78:1);
  }
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=start+r*(cols+1)+c,b=a+1,d=a+cols+2,e=d-1;indices.push(a,e,b,b,e,d);}
 };
 const limbLayer=(li:number)=>{
  const l=LIMBS[li],rect=l.fore?[170,635,260,545]:[690,640,310,540];
  grid(rect,42,100,li);
 };
 limbLayer(0);limbLayer(1);
 grid([20,140,1210,400],120,42,-1);
 limbLayer(2);limbLayer(3);
 const positions=new Float32Array(vertices.length*2),coverage=new Float32Array(masks);
 return {positions,uvs:new Float32Array(uvs),masks:coverage,shades:new Float32Array(shades),kinds:new Float32Array(kinds),indices:new Uint16Array(indices),
  pose(progress:number){
   const cycle=progress*TRAVEL_CYCLES+.06,poses=LIMBS.map(l=>sculpturePose(l,cycle)),tail=sculptureTail(cycle);
   const rowTransforms=LIMBS.map(()=>new Map<number,Rigid>());
   const back=Array.from({length:257},(_,i)=>backAt(i*5,cycle));
   for(let i=0;i<vertices.length;i++){
    const v=vertices[i];let p:Vec;
    if(v.limb<0){p=sculptureBody(v.p,cycle);
     if(v.tail){const {segment:i,t,normal:n,tangent:along,weight:w}=v.tail,a=tail[i],b=tail[i+1],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),x=a[0]+dx*t-dy/len*n+dx/len*along,y=a[1]+dy*t+dx/len*n+dy/len*along;p=[p[0]*(1-w)+x*w,p[1]*(1-w)+y*w];}}
    else {const l=LIMBS[v.limb],pose=poses[v.limb],y=v.p[1];let q=rowTransforms[v.limb].get(y);
     if(!q){q=pose.bones[0];for(let j=1;j<pose.bones.length;j++){
      const widths=l.fore?[0,65,30]:[0,60,40,25];const center=l.source[j][1];
      q=blendRigid(q,pose.bones[j],smooth(center-widths[j],center+widths[j],y));
     }rowTransforms[v.limb].set(y,q);}
     p=transformPoint([v.p[0]*l.scale,v.p[1]*l.scale],q);}
    positions[2*i]=p[0];positions[2*i+1]=p[1];
    // The hidden proximal cap cannot protrude through the back silhouette.
    const bx=clamp(p[0]/5,0,255),bi=Math.floor(bx),by=back[bi]+(back[bi+1]-back[bi])*(bx-bi);
    coverage[i]=masks[i]*(v.limb<0?1:smooth(by+7,by+28,p[1]));
   }
   return positions;
  }
 };
}

export function createSculptureRenderer(canvas:HTMLCanvasElement,image:HTMLImageElement){
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,powerPreference:'low-power'});if(!gl)return null;
 const mesh=createSculptureMesh(),program=gl.createProgram()!,buffers:WebGLBuffer[]=[],shaders:WebGLShader[]=[],texture=gl.createTexture()!;
 const dispose=()=>{buffers.forEach(b=>gl.deleteBuffer(b));shaders.forEach(s=>gl.deleteShader(s));gl.deleteTexture(texture);gl.deleteProgram(program);};
 try{
  for(const [type,source] of [
   [gl.VERTEX_SHADER,`attribute vec2 position;attribute vec2 texcoord;attribute float coverage;attribute float shade;attribute float kind;varying vec2 uv;varying float alpha;varying float tint;varying float body;void main(){uv=texcoord;alpha=coverage;tint=shade;body=kind;gl_Position=vec4(position.x/627.-1.,1.-position.y/313.5,0.,1.);}`],
   [gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D atlas;varying vec2 uv;varying float alpha;varying float tint;void main(){vec4 c=texture2D(atlas,uv);gl_FragColor=vec4(c.rgb*tint,c.a)*alpha;}`]
  ] as const){const s=gl.createShader(type)!;shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'Sculpture shader');gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Sculpture link');gl.useProgram(program);
  const attribute=(name:string,data:Float32Array,size:number,dynamic=false)=>{const b=gl.createBuffer()!;buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);const a=gl.getAttribLocation(program,name);if(a>=0){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,0,0);}return b;};
  const positions=attribute('position',mesh.positions,2,true);attribute('texcoord',mesh.uvs,2);const coverage=attribute('coverage',mesh.masks,1,true);attribute('shade',mesh.shades,1);attribute('kind',mesh.kinds,1);
  const index=gl.createBuffer()!;buffers.push(index);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.uniform1i(gl.getUniformLocation(program,'atlas'),0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return {draw(progress:number){if(gl.isContextLost())return;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);mesh.pose(progress);gl.bindBuffer(gl.ARRAY_BUFFER,positions);gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.positions);gl.bindBuffer(gl.ARRAY_BUFFER,coverage);gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.masks);gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);},dispose};
 }catch(error){dispose();throw error;}
}
