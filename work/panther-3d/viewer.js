import {WebGLRenderer,Scene,HemisphereLight,DirectionalLight,OrthographicCamera,GLTFLoader,Vector3,BufferGeometry,Float32BufferAttribute,Line,LineBasicMaterial,Group,SRGBColorSpace,ACESFilmicToneMapping} from './three-runtime.js';
const $=s=>document.querySelector(s),canvas=$('canvas'),renderer=new WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(1254,627,false);renderer.setClearColor(0xeeeeea,1);renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;
const scene=new Scene();scene.add(new HemisphereLight(0xffffff,0x66666a,2.4));const key=new DirectionalLight(0xffffff,3);key.position.set(4,5,3);scene.add(key);const rim=new DirectionalLight(0xe1e7ee,3.5);rim.position.set(-3,3,-2);scene.add(rim);
const camera=new OrthographicCamera(-1.10875,1.10875,.55375,-.55375,.01,100);camera.position.set(4,.44625,.01625);camera.lookAt(0,.44625,.01625);
const gltf=await new GLTFLoader().loadAsync('/panther/sculpture-3d/model.glb');scene.add(gltf.scene);
const meshes=[],bones=[];gltf.scene.traverse(o=>{if(o.isBone)bones.push(o);if(o.isMesh){meshes.push(o);o.frustumCulled=false;const m=o.material;m.metalness=.42;m.roughness=.72;m.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 vCarving;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCarving = position;');
 s.fragmentShader='varying vec3 vCarving;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 float diagonal=vCarving.z*320.+vCarving.y*470.+6.*sin(vCarving.z*18.);
 float strokes=sin(diagonal)*sin(vCarving.z*51.+vCarving.y*9.);
 vec3 carved=vec3(dFdx(strokes),dFdy(strokes),0.);
 normal=normalize(normal+carved*.055);
 `);
 };}});
gltf.scene.updateMatrixWorld(true);
const skeleton=new Group();scene.add(skeleton);const links=[];for(const b of bones){if(!b.parent?.isBone)continue;const g=new BufferGeometry().setFromPoints([new Vector3(),new Vector3()]),line=new Line(g,new LineBasicMaterial({color:b.name.includes('Hind')?0xffa742:b.name.includes('Front')?0x25c5ed:0xdc514a,depthTest:false}));line.renderOrder=10;skeleton.add(line);links.push({bone:b,line});}skeleton.visible=false;
const ground=new Line(new BufferGeometry().setFromPoints([new Vector3(-1,0,-3),new Vector3(-1,0,3)]),new LineBasicMaterial({color:0xccccca}));scene.add(ground);
function draw(){gltf.scene.updateMatrixWorld(true);for(const {bone,line}of links){const a=bone.parent.getWorldPosition(new Vector3()),b=bone.getWorldPosition(new Vector3());line.geometry.setFromPoints([a,b]);}renderer.render(scene,camera);}
$('#side').onclick=()=>{camera.position.set(4,.44625,.01625);camera.lookAt(0,.44625,.01625);draw()};$('#angle').onclick=()=>{camera.position.set(3,1.15,2);camera.lookAt(0,.4,0);draw()};$('#front').onclick=()=>{camera.position.set(0,.48,4);camera.lookAt(0,.4,0);draw()};$('#skeleton').onchange=e=>{skeleton.visible=e.target.checked;draw()};$('#wire').onchange=e=>{meshes.forEach(o=>o.material.wireframe=e.target.checked);draw()};$('#overlay').oninput=e=>$('#reference').style.opacity=Number(e.target.value)/100;
$('#status').textContent=`Объёмная сетка · ${bones.length} костей · без плоских слоёв. Проверка формы перед настройкой походки.`;draw();
const {createGait}=await import('./gait.js');const gait=createGait(gltf.scene);let cycle=0,playing=false,last=0,frame=0;
$('#play').disabled=false;$('#phase').disabled=false;
function tick(time){if(!playing)return;const dt=last?Math.min((time-last)/1000,.05):0;last=time;cycle+=dt/2.5;gait.apply(cycle);$('#phase').value=Math.round((cycle%1)*1000);draw();frame=requestAnimationFrame(tick)}
$('#play').onclick=()=>{playing=!playing;$('#play').textContent=playing?'Пауза':'Походка';last=0;cancelAnimationFrame(frame);if(playing)frame=requestAnimationFrame(tick)};
$('#phase').oninput=e=>{playing=false;$('#play').textContent='Походка';cancelAnimationFrame(frame);cycle=Number(e.target.value)/1000;gait.apply(cycle);draw()};
const restButton=document.createElement('button');restButton.textContent='Исходная поза';restButton.onclick=()=>{playing=false;$('#play').textContent='Походка';cancelAnimationFrame(frame);gait.reset();draw()};$('header').append(restButton);
