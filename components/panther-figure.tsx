'use client';

import { assetPath } from '@/lib/asset-path';

import {useEffect} from 'react';

export const PANTHER_IMAGE=assetPath('/panther/sculpture/poster.png');

/** The approved reference stays at its native aspect ratio while the
 * replacement animation is unresolved. No experimental rig is rendered. */
export function PantherFigure({onReady}:{onReady:(animated:boolean)=>void}){
  useEffect(()=>{
    let cancelled=false;
    const image=new Image();
    const complete=()=>{if(!cancelled)onReady(false);};
    image.onload=complete;image.onerror=complete;image.src=PANTHER_IMAGE;
    return()=>{cancelled=true;image.onload=null;image.onerror=null;};
  },[onReady]);
  return <div className="panther-figure" data-rig-ready={false}>
    <div className="panther-ground-shadow"><div className="panther-shadow-projection"><span className="panther-static"/></div></div>
    <div className="panther-body"><span className="panther-static"/></div>
  </div>;
}
