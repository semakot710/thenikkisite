'use client';

import {assetPath} from '@/lib/asset-path';
import {useEffect,useRef} from 'react';

export const PANTHER_IMAGE=assetPath('/panther/sculpture/poster-necklace-v1.webp');

/** A scroll-driven, skinned 2D rig. Progress is also the pose clock, so reversing
 * the scroll retraces the same joints without mirroring or turning the head. */
export function PantherFigure({onReady}:{onReady:(animated:boolean)=>void}){
  const figure=useRef<HTMLDivElement>(null),body=useRef<HTMLCanvasElement>(null),shadow=useRef<HTMLCanvasElement>(null),contacts=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    let cancelled=false;
    const image=new Image();
    image.onload=()=>{if(!cancelled)onReady(true);};
    image.onerror=()=>{if(!cancelled)onReady(false);};
    image.src=PANTHER_IMAGE;
    return()=>{cancelled=true;image.onload=null;image.onerror=null;};
  },[onReady]);
  useEffect(()=>{
    const element=figure.current,canvas=body.current,shadowCanvas=shadow.current,contactCanvas=contacts.current;
    const cover=element?.closest<HTMLElement>('.hero-cover');
    if(!element||!canvas||!shadowCanvas||!contactCanvas||!cover)return;
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    const shadowContext=shadowCanvas.getContext('2d'),contactContext=contactCanvas.getContext('2d');
    let cancelled=false,loading=false;
    let rig:typeof import('@/lib/panther-skeletal')|undefined;
    let renderer:ReturnType<typeof import('@/lib/panther-skeletal').createSculptureRenderer>=null;
    const atlas=new Image();
    const showPoster=()=>{element.dataset.rigReady='false';};
    const draw=()=>{
      if(cancelled||preference.matches||!renderer||!rig||canvas.getContext('webgl')?.isContextLost()){showPoster();return;}
      const progress=Number(cover.style.getPropertyValue('--panther-progress'))||0;
      try{
        renderer.draw(progress);
        if(shadowContext){shadowContext.clearRect(0,0,shadowCanvas.width,shadowCanvas.height);shadowContext.drawImage(canvas,0,0,shadowCanvas.width,shadowCanvas.height);}
        if(contactContext){
          contactContext.clearRect(0,0,contactCanvas.width,contactCanvas.height);
          contactContext.save();contactContext.scale(contactCanvas.width/1254,contactCanvas.height/627);
          for(const limb of rig.LIMBS){
            const foot=rig.sculptureFoot(limb,progress*rig.TRAVEL_CYCLES+.06),lift=rig.GROUND-(limb.near?0:5)-foot.y;
            const opacity=.22*Math.max(0,1-lift/48),radius=33+lift*.2;
            contactContext.save();contactContext.translate(foot.x,rig.GROUND+(limb.near?3:-2));contactContext.scale(1,.15);
            const gradient=contactContext.createRadialGradient(0,0,0,0,0,radius);gradient.addColorStop(0,`rgba(0,0,0,${opacity})`);gradient.addColorStop(1,'rgba(0,0,0,0)');
            contactContext.fillStyle=gradient;contactContext.fillRect(-radius,-radius,2*radius,2*radius);contactContext.restore();
          }
          contactContext.restore();
        }
        element.dataset.rigReady='true';
      }catch{renderer?.dispose();renderer=null;showPoster();}
    };
    const resize=()=>{
      const width=Math.min(1880,Math.max(640,Math.round(element.getBoundingClientRect().width*Math.min(devicePixelRatio||1,2)/2)*2));
      if(canvas.width!==width){canvas.width=width;canvas.height=width/2;shadowCanvas.width=width/2;shadowCanvas.height=width/4;contactCanvas.width=width;contactCanvas.height=width/2;}
      draw();
    };
    const start=async()=>{
      if(cancelled||preference.matches||loading)return;
      if(renderer){resize();return;}
      loading=true;
      try{
        rig=await import('@/lib/panther-skeletal');
        if(cancelled||preference.matches)return;
        if(!atlas.src)atlas.src=assetPath(rig.SCULPTURE_IMAGE);
        await atlas.decode();
        if(cancelled||preference.matches)return;
        renderer=rig.createSculptureRenderer(canvas,atlas);resize();
      }catch{showPoster();}finally{loading=false;}
    };
    const onPreference=()=>{if(preference.matches)showPoster();else void start();};
    const onLost=(event:Event)=>{event.preventDefault();renderer?.dispose();renderer=null;showPoster();};
    const onRestored=()=>{void start();};
    const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(element);
    cover.addEventListener('pantherpose',draw);preference.addEventListener('change',onPreference);
    canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);
    void start();
    return()=>{
      cancelled=true;renderer?.dispose();showPoster();resizeObserver.disconnect();
      cover.removeEventListener('pantherpose',draw);preference.removeEventListener('change',onPreference);
      canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);
    };
  },[]);
  return <div ref={figure} className="panther-figure" data-rig-ready={false}>
    <div className="panther-ground-shadow"><div className="panther-shadow-projection"><span className="panther-static"/><canvas ref={shadow} className="panther-canvas"/></div></div>
    <canvas ref={contacts} className="panther-contact-shadows"/>
    <div className="panther-body"><span className="panther-static"/><canvas ref={body} className="panther-canvas"/></div>
  </div>;
}
