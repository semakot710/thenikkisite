'use client';

import {useEffect,useId,useRef} from 'react';
import type {PantherFilm} from '@/lib/panther-film';

type Link={x:number;y:number;angle:number;chain:number};
const necklaceLinks:Link[]=[];
const chainControls=[
 [[0,0],[-13,24],[-25,72],[-26,105],[-26,125],[-18,150],[-6,153],[10,154],[19,119],[40,92]],
 [[7,3],[-4,31],[-17,75],[-16,111],[-12,151],[2,171],[16,164],[27,156],[29,126],[46,95]],
];
chainControls.forEach((control,chain)=>{
 let distance=0,previous=control[0];
 for(let segment=0;segment<3;segment++)for(let n=1;n<=80;n++){
  const t=n/80,u=1-t,[a,b,c,d]=control.slice(segment*3,segment*3+4);
  const x=u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0];
  const y=u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1];
  distance+=Math.hypot(x-previous[0],y-previous[1]);
  if(distance>(chain===0?3.2:2.7)){necklaceLinks.push({x,y,chain,angle:Math.atan2(y-previous[1],x-previous[0])*180/Math.PI});distance=0;}
  previous=[x,y];
 }
});

/** Transparent silver chains anchored to the neck tracked in the original footage. */
export function PantherJewelry({film,staticPose=false}:{film:PantherFilm;staticPose?:boolean}){
  const svg=useRef<SVGSVGElement>(null),group=useRef<SVGGElement>(null),pendant=useRef<SVGGElement>(null);
  const links=useRef<(SVGEllipseElement|null)[]>([]);
  const paths=useRef<(SVGPathElement|null)[]>([]);const id=useId().replaceAll(':','');
  useEffect(()=>{
    const element=svg.current,anchor=group.current,cover=element?.closest('.hero-cover');if(!element||!anchor||!cover)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0,lastTime=0,lastPose=0,lastProgress=0,progress=0,sway=0,speed=0,drive=0;
    const place=()=>{
      const index=Math.max(0,Math.min(film.count-1,progress*(film.count-1))),a=Math.floor(index),b=Math.min(a+1,film.count-1),t=index-a;
      const point=film.neck[a].map((value,k)=>value*(1-t)+film.neck[b][k]*t);
      anchor.setAttribute('transform',`translate(${point[0]} ${point[1]}) rotate(${point[2]})`);
      (cover as HTMLElement).style.setProperty('--panther-shadow-center',`${(1200-point[0])/9}%`);
    };
    const shape=()=>{
      const s=sway;
      const curves=[
        `M0 0 C-13 24 -25 72 -26 105 C${-26+s*.3} 125 ${-18+s*.8} 150 ${-6+s} 153 C${10+s} 154 ${19+s*.6} 119 40 92`,
        `M7 3 C-4 31 -17 75 -16 111 C${-12+s*.45} 151 ${2+s*1.2} 171 ${16+s*1.15} 164 C${27+s*.9} 156 ${29+s*.4} 126 46 95`,
        `M13 5 C4 38 -4 76 -4 110 Q${4+s*.7} 150 ${21+s*1.4} 184 L49 98`,
      ];
      paths.current.forEach((path,index)=>path?.setAttribute('d',curves[Math.floor(index/3)]));
      necklaceLinks.forEach((link,i)=>{const weight=Math.min(1,Math.max(0,(link.y-25)/130))**2*(link.chain===0?1:1.15);links.current[i]?.setAttribute('transform',`translate(${link.x+s*weight} ${link.y}) rotate(${link.angle})`);});
      pendant.current?.setAttribute('transform',`translate(${21+s*1.4} 184) rotate(${-s*1.2})`);
    };
    const tick=(now:number)=>{
      frame=0;const dt=Math.min(.035,lastTime?(now-lastTime)/1000:1/60);lastTime=now;
      const active=now-lastPose<100&&!reduced.matches&&!staticPose&&!document.hidden;
      const target=active?drive:0;const steps=Math.max(1,Math.ceil(dt/.008));
      for(let i=0;i<steps;i++){const h=dt/steps;speed+=(72*(target-sway)-13*speed)*h;sway+=speed*h;}
      shape();
      if(!document.hidden&&(active||Math.abs(sway)>.015||Math.abs(speed)>.02))frame=requestAnimationFrame(tick);
    };
    const pose=(event:Event)=>{
      const next=staticPose?55/(film.count-1):(event as CustomEvent<{progress:number}>).detail.progress;if(!Number.isFinite(next))return;
      const now=performance.now(),elapsed=Math.max(.016,(now-lastPose)/1000),velocity=(next-lastProgress)/elapsed;
      progress=next;lastProgress=next;lastPose=now;
      drive=reduced.matches||staticPose?0:Math.max(-7,Math.min(7,-velocity*8+Math.sin((310+next*85)/110*Math.PI*2)*3*Math.min(1,Math.abs(velocity)*8)));
      place();if(!frame&&!reduced.matches){lastTime=0;frame=requestAnimationFrame(tick);}
    };
    progress=Number((cover as HTMLElement).style.getPropertyValue('--panther-progress'))||0;
    if(reduced.matches||staticPose)progress=55/(film.count-1);
    place();shape();cover.addEventListener('pantherpose',pose);
    return()=>{cancelAnimationFrame(frame);cover.removeEventListener('pantherpose',pose);};
  },[film,staticPose]);
  return <svg ref={svg} className="panther-jewelry" viewBox="0 0 900 450" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" x2="1" y1="0" y2=".2"><stop stopColor="#656565"/><stop offset=".3" stopColor="#dddcd7"/><stop offset=".54" stopColor="#979792"/><stop offset=".8" stopColor="#eeede9"/><stop offset="1" stopColor="#777773"/></linearGradient></defs>
    <g ref={group} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {[0,1,2].flatMap(chain=>[
        <path key={`${chain}a`} ref={el=>{paths.current[chain*3]=el;}} stroke="#282828" strokeWidth={chain===2?1.7:1.3} opacity=".75"/>,
        <path key={`${chain}b`} ref={el=>{paths.current[chain*3+1]=el;}} stroke={`url(#${id})`} strokeWidth={chain===2?.9:.45} strokeDasharray={chain===2?undefined:chain===0?'2.2 1.1':'1.4 1'}/>,
        <path key={`${chain}c`} ref={el=>{paths.current[chain*3+2]=el;}} stroke="#d8d7d3" strokeWidth={chain===0?.5:.35} opacity={chain===2?.65:0}/>,
      ])}
      {necklaceLinks.map((link,i)=><ellipse key={`link-${i}`} ref={el=>{links.current[i]=el;}} rx={link.chain===0?1.7:1.3} ry={i%2===0?.75:.4} stroke={`url(#${id})`} strokeWidth={link.chain===0?.75:.6}/>)}
      <g ref={pendant}><ellipse cy="2" rx="1.7" ry="2.8" stroke="#bab9b4" strokeWidth="1"/><path d="M-1.9 5 L2.1 5 1.2 23 -1.6 25 Z" fill={`url(#${id})`} stroke="#888783" strokeWidth=".5"/><path d="M0 6 L-.2 23" stroke="#edede8" strokeWidth=".7"/></g>
    </g>
  </svg>;
}
