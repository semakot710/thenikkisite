'use client';

import { assetPath } from '@/lib/asset-path';
import { PANTHER_SEQUENCE } from '@/lib/panther-sequence-config';

import {useEffect,useRef} from 'react';

export const PANTHER_IMAGE=assetPath('/panther/sculpture/poster-necklace-v1.webp');

/** Keep the sculpture intact; the scene translates it together with its shadow. */
export function PantherFigure({onReady}:{onReady:(animated:boolean)=>void}){
  const figure=useRef<HTMLDivElement>(null),body=useRef<HTMLCanvasElement>(null),shadow=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    let cancelled=false;
    const image=new Image();
    image.onload=()=>{if(!cancelled)onReady(true);};
    image.onerror=()=>{if(!cancelled)onReady(false);};
    image.src=PANTHER_IMAGE;
    return()=>{cancelled=true;image.onload=null;image.onerror=null;};
  },[onReady]);
  useEffect(()=>{
    const sequence=PANTHER_SEQUENCE,element=figure.current,canvas=body.current,shadowCanvas=shadow.current;
    const cover=element?.closest<HTMLElement>('.hero-cover');
    if(!sequence||!element||!canvas||!shadowCanvas||!cover)return;
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    let cancelled=false;
    let player:ReturnType<typeof import('@/lib/panther-sequence').createSequencePlayer>=null;
    const showPoster=()=>{element.dataset.rigReady='false';};
    const draw=()=>{
      if(preference.matches){showPoster();return;}
      void player?.draw(Number(cover.style.getPropertyValue('--panther-progress'))||0);
    };
    void import('@/lib/panther-sequence').then(({createSequencePlayer})=>{
      if(cancelled)return;
      player=createSequencePlayer(canvas,shadowCanvas,sequence,assetPath,available=>{
        element.dataset.rigReady=String(available&&!preference.matches);
      });
      draw();
    }).catch(showPoster);
    cover.addEventListener('pantherpose',draw);
    preference.addEventListener('change',draw);
    return()=>{cancelled=true;player?.dispose();showPoster();cover.removeEventListener('pantherpose',draw);preference.removeEventListener('change',draw);};
  },[]);
  return <div ref={figure} className="panther-figure" data-rig-ready={false}>
    <div className="panther-ground-shadow"><div className="panther-shadow-projection"><span className="panther-static"/><canvas ref={shadow} className="panther-canvas"/></div></div>
    <div className="panther-body"><span className="panther-static"/><canvas ref={body} className="panther-canvas"/></div>
  </div>;
}
