import {RIG_WIDTH,RIG_HEIGHT,skinPoint,deformPoint,legPose,legs,type SkinPoint} from './panther-rig';

export function createRigMesh() {
  const columns=112,rows=56,skins:SkinPoint[]=[],uvs:number[]=[],masks:number[]=[],indices:number[]=[];
  for(const layer of [0,2,1,3,4]) {
    const offset=skins.length;
    for(let row=0;row<=rows;row++)for(let col=0;col<=columns;col++) {
      const skin=skinPoint(col/columns*RIG_WIDTH,row/rows*RIG_HEIGHT,layer);
      skins.push(skin);uvs.push(col/columns,row/rows);masks.push(skin.mask);
    }
    for(let row=0;row<rows;row++)for(let col=0;col<columns;col++) {
      const a=offset+row*(columns+1)+col,b=a+1,c=a+columns+1,d=c+1;
      if([a,b,c,d].every(i=>skins[i].mask===0))continue;
      indices.push(a,c,b,b,c,d);
    }
  }
  const positions=new Float32Array(skins.length*2);
  return {uvs:new Float32Array(uvs),masks:new Float32Array(masks),indices:new Uint16Array(indices),positions,
    pose(cycles:number){
      const poses=legs.map(leg=>legPose(leg,cycles));
      skins.forEach((skin,i)=>{const point=deformPoint(skin,poses,cycles);positions[i*2]=point[0];positions[i*2+1]=point[1];});
      return positions;
    }};
}

const vertexSource=`attribute vec2 a_position;attribute vec2 a_uv;attribute float a_mask;varying vec2 v_uv;varying float v_mask;
void main(){v_uv=a_uv;v_mask=a_mask;gl_Position=vec4(a_position.x/1254.0*2.0-1.0,1.0-a_position.y/627.0*2.0,0.,1.);}`;
const fragmentSource=`precision mediump float;uniform sampler2D u_image;varying vec2 v_uv;varying float v_mask;
void main(){gl_FragColor=texture2D(u_image,v_uv)*v_mask;}`;

export function createPantherRenderer(canvas:HTMLCanvasElement,image:HTMLImageElement,mesh:ReturnType<typeof createRigMesh>) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)return null;
  const shaders:WebGLShader[]=[],buffers:WebGLBuffer[]=[];
  const program=gl.createProgram(),texture=gl.createTexture();
  if(!program||!texture)return null;
  const dispose=()=>{buffers.forEach(buffer=>gl.deleteBuffer(buffer));shaders.forEach(shader=>gl.deleteShader(shader));gl.deleteProgram(program);gl.deleteTexture(texture);};
  try {
    for(const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]] as const) {
      const shader=gl.createShader(type);if(!shader)throw new Error('Shader unavailable');
      shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('Panther shader compilation failed');
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Panther shader link failed');
    gl.useProgram(program);
    const attribute=(name:string,data:Float32Array,usage:number,size=2)=>{
      const buffer=gl.createBuffer();if(!buffer)throw new Error('Buffer unavailable');buffers.push(buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,usage);
      const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,0,0);
      return buffer;
    };
    const positionBuffer=attribute('a_position',mesh.positions,gl.DYNAMIC_DRAW);
    attribute('a_uv',mesh.uvs,gl.STATIC_DRAW);
    attribute('a_mask',mesh.masks,gl.STATIC_DRAW,1);
    const indexBuffer=gl.createBuffer();if(!indexBuffer)throw new Error('Index buffer unavailable');buffers.push(indexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program,'u_image'),0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    return {draw(positions:Float32Array){
      if(gl.isContextLost())return;
      gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER,positionBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,positions);
      gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
    },dispose};
  }catch {dispose();return null;}
}
