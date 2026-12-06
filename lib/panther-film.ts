export type PantherFilm = {
  width:number; height:number; count:number; cols:number; rows:number;
  perPage:number; pages:number; neck:[number,number,number][];
};

/** Blend adjacent photographed frames in premultiplied alpha, without deforming anatomy. */
export function createFilmRenderer(canvas:HTMLCanvasElement,images:HTMLImageElement[],film:PantherFilm){
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  if(!gl)return null;
  const makeShader=(type:number,source:string)=>{
    const shader=gl.createShader(type)!;gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);throw new Error('Panther shader compilation failed');}
    return shader;
  };
  const vertex=makeShader(gl.VERTEX_SHADER,`attribute vec2 corner; varying vec2 uv;
    void main(){uv=corner;gl_Position=vec4(corner.x*2.-1.,1.-corner.y*2.,0.,1.);}`);
  const fragment=makeShader(gl.FRAGMENT_SHADER,`precision mediump float;
    varying vec2 uv; uniform sampler2D a;uniform sampler2D b;
    uniform vec4 rectA;uniform vec4 rectB;uniform float blend;
    void main(){gl_FragColor=mix(texture2D(a,rectA.xy+uv*rectA.zw),texture2D(b,rectB.xy+uv*rectB.zw),blend);}`);
  const program=gl.createProgram()!;gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Panther shader linking failed');
  gl.useProgram(program);
  const buffer=gl.createBuffer()!;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),gl.STATIC_DRAW);
  const attribute=gl.getAttribLocation(program,'corner');gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
  const uniforms=Object.fromEntries(['a','b','rectA','rectB','blend'].map(key=>[key,gl.getUniformLocation(program,key)]));
  gl.uniform1i(uniforms.a,0);gl.uniform1i(uniforms.b,1);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  // Only the two atlas pages needed for the current sample occupy GPU memory.
  const textures=new Map<number,WebGLTexture>();
  const rect=(index:number)=>{
    const cell=index%film.perPage,col=cell%film.cols,row=Math.floor(cell/film.cols);
    const insetX=.5/(film.width*film.cols),insetY=.5/(film.height*film.rows);
    return [col/film.cols+insetX,row/film.rows+insetY,1/film.cols-2*insetX,1/film.rows-2*insetY];
  };
  const bind=(page:number,unit:number)=>{
    gl.activeTexture(gl.TEXTURE0+unit);
    let texture=textures.get(page);
    if(!texture){
      texture=gl.createTexture()!;textures.set(page,texture);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[page]);
    }else gl.bindTexture(gl.TEXTURE_2D,texture);
  };
  return {
    draw(progress:number){
      const frame=Math.max(0,Math.min(1,progress))*(film.count-1),first=Math.floor(frame),second=Math.min(first+1,film.count-1);
      const pageA=Math.floor(first/film.perPage),pageB=Math.floor(second/film.perPage);
      for(const [page,texture] of textures)if(page!==pageA&&page!==pageB){gl.deleteTexture(texture);textures.delete(page);}
      bind(pageA,0);bind(pageB,1);
      gl.uniform4fv(uniforms.rectA,rect(first));gl.uniform4fv(uniforms.rectB,rect(second));gl.uniform1f(uniforms.blend,frame-first);
      gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,6);
    },
    dispose(){textures.forEach(texture=>gl.deleteTexture(texture));gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);}
  };
}
