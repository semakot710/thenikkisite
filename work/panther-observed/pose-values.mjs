import {LIMBS,limbPose} from '../../lib/panther-gait.ts';
for(const p of [0,.25,.5,.68,.72,.78,.85,.95]) {const l=LIMBS[3],r=limbPose(l,p+l.contact); console.log(p,r.root.map(v=>Math.round(v)),r.joints.map(v=>v.map(Math.round)));}
