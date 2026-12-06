import json,math
from pathlib import Path
src=Path('/Users/makbookair/Documents/Codex/2026-11-26/new-chat/work/gait_research')
j=json.loads((src/'forelimb-measured-cycle.json').read_text());root=Path(__file__).resolve().parents[2]
keys=['upperArm','forearm','metacarpus','digits'];rows=[]
for i in range(0,200,4):
 rows.append([round(-math.radians(j['anglesDeg'][k][i]),6) for k in keys]+[round(v,7) for v in j['pointsLocomotionRemovedMetres']['toe'][i]])
text='''/** Measured mean domestic-cat forelimb cycle, retimed by panther-gait.ts.
 * Rahmati et al. (2025), doi:10.1113/JP287448; 211 strides in seven cats.
 * Source: BorisPrilutskyLab/CatForelimbNeuromechanics, MotionData.GenericCat.
 * BSD-3-Clause; see third-party/CatForelimbNeuromechanics-LICENSE.
 * Rows: upper arm, forearm, metacarpus, digit angles (radians, y down),
 * detrended toe x/y (metres, y up). Phase zero is touchdown.
 */
export const REFERENCE_STANCE='''+str(j['timing']['stanceFraction'])+''';
const samples:readonly (readonly number[])[]='''+json.dumps(rows,separators=(',',':'))+''';
export function referenceSample(phase:number):number[] {
 const count=samples.length,p=((phase%1)+1)%1*count,i=Math.floor(p),t=p-i;
 const a=samples[(i-1+count)%count],b=samples[i],c=samples[(i+1)%count],d=samples[(i+2)%count];
 return b.map((v,k)=>.5*(2*v+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t));
}
'''
(root/'lib/panther-reference.ts').write_text(text)
(root/'third-party').mkdir(exist_ok=True)
(root/'third-party/CatForelimbNeuromechanics-LICENSE').write_text((src/'LICENSE').read_text())
print('Exported 50 measured forelimb samples and source license')
