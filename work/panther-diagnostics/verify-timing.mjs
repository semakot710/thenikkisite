import assert from 'node:assert/strict';
import {advanceTravel} from '../../lib/panther-gait.ts';
function run(rate,cap=Infinity){let state={position:0,velocity:0};for(let i=0;i<rate*2;i++)state=advanceTravel(state,1,Math.min(1/rate,cap));return state;}
const baseline=run(120),results=[10,15,20,30,60,120,144].map(hz=>{const actual=run(hz);assert.ok(Math.abs(actual.position-baseline.position)<.002);assert.ok(Math.abs(actual.velocity-baseline.velocity)<.002);return{hz,...actual};});
assert.ok(baseline.position-run(10,.05).position>.25,'The old 50 ms cap must reproduce the slowdown');
console.log(JSON.stringify({afterTwoSeconds:results,old10fps:run(10,.05)},null,2));
