import {LIMBS,STAGE_WIDTH,STAGE_HEIGHT,TRAVEL_CYCLES,limbPose,smooth,transformPoint,blendRigid,type Vec,type Rigid} from '../../lib/panther-gait';
import {createBodyFrame,torsoPoint,jewelryPoint,bindTail,poseTail,type TailBinding} from '../../lib/panther-body';

export const PANTHER_WALK_IMAGE='/panther/articulated-v3/parts.webp';
export const PANTHER_POSTER='/panther/stride-v2/poster.webp';
export const PANTHER_CLEAN_NECK='/panther/articulated-v3/clean-neck.png';
export const PANTHER_JEWELRY='/panther/articulated-v3/jewelry.png';
export const PANTHER_WALK_ASSETS=[PANTHER_WALK_IMAGE,PANTHER_CLEAN_NECK,PANTHER_JEWELRY];
type Vertex={source:Vec;limb:number;tail?:TailBinding;copyFrom:number;bone?:number;joint?:boolean};

/** Connected limb surfaces with rigid bone sections and local joint blends. */
export function createWalkMesh(){
 const vertices:Vertex[]=[],uvs:number[]=[],masks:number[]=[],shades:number[]=[],bodyLayers:number[]=[],orientations:number[]=[],indices:number[]=[];
 const sharedVertices=new Map<string,number>();
 const layer=(li:number,underBody=false)=>{
  const limb=li>=0?LIMBS[li]:null;
  const rect=limb?(limb.fore?[760,560,335,660]:[140,560,390,660]):[0,120,1254,400];
  let activeBone:number|undefined,activeJoint=false;
  const append=(x:number,y:number,extraMask=1)=>{
   const tail=!limb&&x<370?bindTail([x,y-105]):undefined;
   const key=`${li}:${activeBone}:${activeJoint}:${x}:${y}`;
   const copyFrom=sharedVertices.get(key)??-1;
   if(copyFrom<0)sharedVertices.set(key,vertices.length);
   vertices.push({source:[x,y],limb:li,tail,copyFrom,bone:activeBone,joint:activeJoint});
   const inAtlas=limb?smooth(rect[0],rect[0]+2,x)*(1-smooth(rect[0]+rect[2]-2,rect[0]+rect[2],x))*smooth(rect[1],rect[1]+2,y)*(1-smooth(rect[1]+rect[3]-2,rect[1]+rect[3],y)):1;
   const restY=limb?limb.root[1]+(y-limb.source[0][1])*limb.scale:0;
   const front=limb?.near&&!underBody?smooth(limb.fore?225:200,limb.fore?365:310,restY):1;
   uvs.push(x/1254,y/1254);orientations.push(-1);masks.push(limb?extraMask*front*inAtlas*smooth(limb.fore?650:610,limb.fore?760:690,y):1);shades.push(limb&&!limb.near?.76:1);bodyLayers.push(limb?0:1);
  };
  const grid=(start:number,cols:number,rows:number)=>{
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const a=start+row*(cols+1)+col,b=a+1,c=a+cols+1,d=c+1;indices.push(a,c,b,b,c,d);
   }
  };
  if(limb){
   // Every bone section is rigid, with circular joint skin over the shared pivot.
   const joints=limb.source;
   for(let bone=0;bone<4;bone++){
    activeBone=bone;activeJoint=false;
    const y0=bone===0?rect[1]:joints[bone][1]-2,y1=bone===3?rect[1]+rect[3]:joints[bone+1][1]+2;
    const cols=32,rows=Math.max(2,Math.ceil((y1-y0)/8)),start=vertices.length;
    for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
     const y=y0+(y1-y0)*row/rows;
     append(rect[0]+rect[2]*col/cols,y,(bone===0?1:smooth(y0,y0+4,y))*(bone===3?1:1-smooth(y1-4,y1,y)));
    }grid(start,cols,rows);
   }
   for(let joint=1;joint<4;joint++){
    if(limb.fore&&joint===3)continue;
    activeBone=joint-1;activeJoint=true;
    const center=joints[joint],radius=(limb.fore?[0,55,43]:[0,94,43,40])[joint],start=vertices.length,cols=24,rows=24;
    for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
     const x=center[0]+radius*(2*col/cols-1),y=center[1]+radius*(2*row/rows-1);
     append(x,y,1-smooth(radius-3,radius,Math.hypot(x-center[0],y-center[1])));
    }grid(start,cols,rows);
   }

  }else{
   const cols=112,rows=36,start=vertices.length;
   for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++)append(rect[0]+rect[2]*col/cols,rect[1]+rect[3]*row/rows);
   grid(start,cols,rows);
  }
 };
 layer(0);layer(1);layer(2,true);layer(3,true);layer(-1);layer(2);layer(3);
 // A separate transparent metal surface, registered to the original neck.
 const jewelryStart=vertices.length,cols=20,rows=72;
 for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
  const u=col/cols,v=row/rows;
  vertices.push({source:[944+96*u,175+292*v],limb:-2,copyFrom:-1});
  uvs.push((923+130*u)/1254,(163+473*v)/1254);
  masks.push(1);shades.push(1);bodyLayers.push(2);orientations.push(-1);
 }
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const a=jewelryStart+row*(cols+1)+col,b=a+1,c=a+cols+1,d=c+1;indices.push(a,c,b,b,c,d);
 }
 const positions=new Float32Array(vertices.length*2),coverage=new Float32Array(masks);
 return {orientations:new Int8Array(orientations),uvs:new Float32Array(uvs),masks:coverage,shades:new Float32Array(shades),bodyLayers:new Float32Array(bodyLayers),indices:new Uint16Array(indices),positions,
  pose(progress:number){
   const cycles=progress*TRAVEL_CYCLES+.06,body=createBodyFrame(cycles),poses=LIMBS.map(l=>limbPose(l,cycles,body));
   const rowTransforms=LIMBS.map(()=>new Map<number,Rigid>());
   for(let i=0;i<vertices.length;i++){
    const v=vertices[i];
    // The near limbs are composited behind and in front of the torso. Their
    // positions are identical; calculate once instead of skinning twice.
    if(v.copyFrom>=0){positions[i*2]=positions[v.copyFrom*2];positions[i*2+1]=positions[v.copyFrom*2+1];continue;}
    let point:Vec;
    if(v.limb===-2){
     point=jewelryPoint([v.source[0],v.source[1]-105],body);
    }else if(v.limb>=0){
     const limb=LIMBS[v.limb],bones=poses[v.limb].bones,y=v.source[1];
     // Influence changes only inside the joint neighbourhoods. The humerus,
     // forearm, tibia and metacarpus retain a single rigid transform elsewhere.
     const bone=v.bone??0;
     const q=v.joint?blendRigid(bones[bone],bones[bone+1],.5):bones[bone];
     point=transformPoint([v.source[0]*limb.scale,y*limb.scale],q);
     // The socket is already shared with the moving girdle. Do not pull the
     // proximal skin towards a second transform: that folded the upper limb.
    }else{
     const [x,sy]=v.source,y=sy-105;point=torsoPoint([x,y],body);
     if(v.tail){const tail=poseTail(v.tail,body),w=v.tail.weight;point=[point[0]*(1-w)+tail[0]*w,point[1]*(1-w)+tail[1]*w];}
    }
    positions[i*2]=point[0];positions[i*2+1]=point[1];
   }
   return positions;
  },
 };
}

export function createWalkRenderer(canvas:HTMLCanvasElement,image:HTMLImageElement,debugLayers=false,accessories?:readonly HTMLImageElement[]) {
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)return null;
  const mesh=createWalkMesh(),shaders:WebGLShader[]=[],buffers:WebGLBuffer[]=[];
  const program=gl.createProgram(),texture=gl.createTexture(),textures:WebGLTexture[]=[];
  if(!program||!texture)return null;
  textures.push(texture);
  const dispose=()=>{shaders.forEach(s=>gl.deleteShader(s));buffers.forEach(b=>gl.deleteBuffer(b));textures.forEach(t=>gl.deleteTexture(t));gl.deleteProgram(program);};
  try {
    const sources=[
      [gl.VERTEX_SHADER,`attribute vec2 position;attribute vec2 texcoord;attribute float coverage;attribute float shade;attribute float bodyLayer;
        varying vec2 uv;varying float alpha;varying float tint;varying float torso;
        void main(){uv=texcoord;alpha=coverage;tint=shade;torso=bodyLayer;gl_Position=vec4(position.x/${STAGE_WIDTH}.0*2.-1.,1.-position.y/${STAGE_HEIGHT}.0*2.,0.,1.);}`],
      [gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D parts;uniform sampler2D cleanNeck;uniform sampler2D jewelry;uniform float separated;uniform float glint;varying vec2 uv;varying float alpha;varying float tint;varying float torso;
        void main(){
          if(torso>1.5){
            vec4 metal=texture2D(jewelry,uv)*separated;
            float gray=dot(metal.rgb,vec3(.299,.587,.114));
            float shine=.16*exp(-pow((uv.y*1254.-glint)/24.,2.));
            gl_FragColor=vec4(vec3(min(metal.a,gray+shine*metal.a)),metal.a);return;
          }
          float mask=1.;vec2 p=uv*1254.-vec2(0.,105.);
          if(torso>.5&&p.x<520.){
            // The thigh supplies the lower rump silhouette. Evaluate the
            // junction per pixel so a feather cannot expose mesh-sized steps.
            // Match the actual tail's lower tangent before removing the
            // disconnected stump baked into the torso atlas at x=285..440.
            // The old straight clipping line narrowed the tail abruptly.
            float t=clamp((p.x-220.)/120.,0.,1.);
            float tailEdge=280.-60.*t-42.*t*t+48.*t*t*t;
            float hipX=max(0.,p.x-340.);
            float edge=tailEdge+.006*hipX*hipX;
            mask=1.-smoothstep(edge-1.5,edge+1.5,p.y)*smoothstep(220.,240.,p.x);
          }
          vec4 sampleColor=texture2D(parts,uv);
          if(torso>.5){
            float patch=smoothstep(915.,939.,p.x)*(1.-smoothstep(1040.,1070.,p.x))*smoothstep(40.,60.,p.y);
            sampleColor=mix(sampleColor,texture2D(cleanNeck,uv),patch*separated);
          }
          vec4 color=sampleColor*alpha*mask;gl_FragColor=vec4(${debugLayers?'(torso>.5?vec3(.9,.1,.1):vec3(.1,.3,.9))*color.a':'color.rgb*tint'},color.a);
        }`],
    ] as const;
    for(const [type,source] of sources) {
      const shader=gl.createShader(type);if(!shader)throw new Error('Shader unavailable');
      shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('Panther shader compilation failed');
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Panther shader link failed');
    gl.useProgram(program);
    const attribute=(name:string,data:Float32Array,size:number,usage:number)=>{
      const buffer=gl.createBuffer();if(!buffer)throw new Error('Buffer unavailable');buffers.push(buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,usage);
      const at=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,size,gl.FLOAT,false,0,0);
      return buffer;
    };
    const positionBuffer=attribute('position',mesh.positions,2,gl.DYNAMIC_DRAW);
    attribute('texcoord',mesh.uvs,2,gl.STATIC_DRAW);
    attribute('coverage',mesh.masks,1,gl.STATIC_DRAW);
    attribute('shade',mesh.shades,1,gl.STATIC_DRAW);
    attribute('bodyLayer',mesh.bodyLayers,1,gl.STATIC_DRAW);
    const indexBuffer=gl.createBuffer();if(!indexBuffer)throw new Error('Buffer unavailable');buffers.push(indexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.uniform1i(gl.getUniformLocation(program,'parts'),0);
    for(let i=0;i<2;i++){
      const t=gl.createTexture();if(!t)throw new Error('Texture unavailable');textures.push(t);
      gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,accessories?.[i]??image);
      gl.uniform1i(gl.getUniformLocation(program,i===0?'cleanNeck':'jewelry'),i+1);
    }
    gl.uniform1f(gl.getUniformLocation(program,'separated'),accessories?.length===2?1:0);
    const glint=gl.getUniformLocation(program,'glint');
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    return {
      draw(progress:number) {
        if(gl.isContextLost())return;
        gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(glint,350+150*Math.sin((progress*TRAVEL_CYCLES+.06)*Math.PI*2-.3));
        gl.bindBuffer(gl.ARRAY_BUFFER,positionBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.pose(progress));
        gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
      },dispose,
    };
  }catch{dispose();return null;}
}
