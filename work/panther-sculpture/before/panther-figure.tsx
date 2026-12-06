'use client';

import {useEffect,useRef,useState} from 'react';
import {LIMBS,TRAVEL_CYCLES,GROUND,footSample} from '@/lib/panther-gait';
import {createWalkRenderer,PANTHER_POSTER,PANTHER_WALK_ASSETS} from '@/lib/panther-walk';

export const PANTHER_IMAGE=PANTHER_POSTER;

export function PantherFigure({onReady}:{onReady:(animated:boolean)=>void}){
  const body=useRef<HTMLCanvasElement>(null),shadow=useRef<HTMLCanvasElement>(null),contacts=useRef<HTMLCanvasElement>(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const canvas=body.current,shadowCanvas=shadow.current,cover=canvas?.closest('.hero-cover');
    if(!canvas||!shadowCanvas||!cover)return;
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    let cancelled=false,progress=0,images:HTMLImageElement[]=[];
    let renderer:ReturnType<typeof createWalkRenderer>=null;
    const shadowContext=shadowCanvas.getContext('2d'),contactCanvas=contacts.current,contactContext=contactCanvas?.getContext('2d');
    const draw=()=>{
      if(!renderer)return;
      renderer.draw(preference.matches?0:progress);
      shadowContext?.clearRect(0,0,shadowCanvas.width,shadowCanvas.height);
      shadowContext?.drawImage(canvas,0,0,shadowCanvas.width,shadowCanvas.height);
      if(contactContext&&contactCanvas){
        contactContext.clearRect(0,0,contactCanvas.width,contactCanvas.height);
        contactContext.save();contactContext.scale(contactCanvas.width/1254,contactCanvas.height/627);
        const cycle=(preference.matches?0:progress)*TRAVEL_CYCLES+.06;
        for(const limb of LIMBS){
          const foot=footSample(limb,cycle),height=GROUND-(limb.near?0:5)-foot.y;
          const opacity=.23*Math.exp(-height/24);
          contactContext.save();contactContext.translate(foot.x-18,GROUND+(limb.near?2:-3));contactContext.scale(46+height*.16,8+height*.12);
          const gradient=contactContext.createRadialGradient(0,0,0,0,0,1);
          gradient.addColorStop(0,`rgba(0,0,0,${opacity})`);gradient.addColorStop(.5,`rgba(0,0,0,${opacity*.48})`);gradient.addColorStop(1,'rgba(0,0,0,0)');
          contactContext.fillStyle=gradient;contactContext.beginPath();contactContext.arc(0,0,1,0,Math.PI*2);contactContext.fill();contactContext.restore();
        }
        contactContext.restore();
      }
    };
    const resize=()=>{
      const width=Math.min(1800,Math.max(500,Math.ceil(canvas.getBoundingClientRect().width*Math.min(devicePixelRatio||1,2))));
      canvas.width=width;canvas.height=Math.round(width/2);shadowCanvas.width=Math.min(width,900);shadowCanvas.height=Math.round(shadowCanvas.width/2);if(contactCanvas){contactCanvas.width=Math.min(width,1254);contactCanvas.height=Math.round(contactCanvas.width/2);}draw();
    };
    const initialize=()=>{
      if(cancelled||images.length!==3)return;
      renderer?.dispose();
      try{renderer=createWalkRenderer(canvas,images[0],false,images.slice(1));}catch{renderer=null;}
      progress=Number((cover as HTMLElement).style.getPropertyValue('--panther-progress'))||0;
      resize();setReady(!!renderer);onReady(!!renderer);
    };
    const pose=(event:Event)=>{const next=(event as CustomEvent<{progress:number}>).detail.progress;if(Number.isFinite(next)){progress=next;draw();}};
    const lost=(event:Event)=>{event.preventDefault();setReady(false);onReady(false);};
    cover.addEventListener('pantherpose',pose);canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',initialize);
    const observer=new ResizeObserver(resize);observer.observe(canvas);
    preference.addEventListener('change',draw);
    Promise.all(PANTHER_WALK_ASSETS.map(src=>new Promise<HTMLImageElement>((resolve,reject)=>{
      const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src;
    }))).then(loaded=>{
      images=loaded;
      initialize();
    }).catch(()=>{if(!cancelled)onReady(false);});
    return()=>{
      cancelled=true;observer.disconnect();cover.removeEventListener('pantherpose',pose);renderer?.dispose();preference.removeEventListener('change',draw);
      canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',initialize);
    };
  },[onReady]);
  return <div className="panther-figure" data-rig-ready={ready}>
    <div className="panther-ground-shadow"><div className="panther-shadow-projection"><span className="panther-static"/><canvas ref={shadow} className="panther-canvas"/></div></div>
    <canvas ref={contacts} className="panther-contact-shadows"/>
    <div className="panther-body"><span className="panther-static"/><canvas ref={body} className="panther-canvas"/></div>
  </div>;
}
