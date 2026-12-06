/** Rest landmarks measured in the panther atlas, not the reference's skin.
 * Axes: animal faces +X; Y points towards the floor. All joints are rigid
 * rotations of fixed-length bones. A scapula is distinct from the humerus.
 */
export type AnatomicalPoint=readonly [number,number];
const TAU=Math.PI*2;
const phase=(x:number)=>((x%1)+1)%1;
export const FORE_SOCKET:AnatomicalPoint=[899,260];
export const HIND_SOCKET:AnatomicalPoint=[445,215];
export function girdle(cycle:number,fore:boolean,near:boolean){
 const offset:AnatomicalPoint=near?[0,0]:[-23,-5];
 if(fore){
  const p=phase(cycle-(near?.275:.775));
  // Cranial rotation in recovery; caudal rotation during the loaded step.
  // Continuous angle/velocity at both transitions, with no socket scaling.
  const angle=.20*(p<.625?-Math.cos(Math.PI*p/.625):Math.cos(Math.PI*(p-.625)/.375));
  const pivot:AnatomicalPoint=[850+offset[0],134+offset[1]];
  return {pivot,angle,translation:[-50*angle,0] as AnatomicalPoint,rest:[FORE_SOCKET[0]+offset[0],FORE_SOCKET[1]+offset[1]] as AnatomicalPoint};
 }
 // Both hip sockets belong to ONE pelvis. Left/right leg phases do not
 // independently tug or inflate the rump or the tail attachment.
 return {pivot:[445,185] as AnatomicalPoint,angle:.025*Math.sin(TAU*(cycle-.12)),translation:[0,0] as AnatomicalPoint,rest:[HIND_SOCKET[0]+offset[0],HIND_SOCKET[1]+offset[1]] as AnatomicalPoint};
}
export function girdleLocal(point:AnatomicalPoint,cycle:number,fore:boolean,near:boolean):AnatomicalPoint{
 const g=girdle(cycle,fore,near),x=point[0]-g.pivot[0],y=point[1]-g.pivot[1],c=Math.cos(g.angle),s=Math.sin(g.angle);
 return [g.pivot[0]+g.translation[0]+x*c-y*s,g.pivot[1]+g.translation[1]+x*s+y*c];
}
