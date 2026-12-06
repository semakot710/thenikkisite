import {referenceSample,REFERENCE_STANCE} from '../../lib/panther-reference.ts';
for(const p of [0,.44,.49,.55,.6,.65,.68,.70,.75,.8,.85,.9,.95,.9999]){let r=referenceSample(p<.68?p/.68*REFERENCE_STANCE:REFERENCE_STANCE+(p-.68)/.32*(1-REFERENCE_STANCE));console.log(p,r.slice(0,4).map(a=>Math.round(a*180/Math.PI)));}
