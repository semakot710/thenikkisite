import json,math
j=json.load(open('/Users/makbookair/Documents/Codex/2026-11-26/new-chat/work/gait_research/forelimb-measured-cycle.json'))
source=[(925,745),(870,925),(877,1120),(889,1172),(940,1184)]
lengths=[math.dist(a,b)*.85 for a,b in zip(source,source[1:])]
keys=['upperArm','forearm','metacarpus','digits']
root=[]
for i,p in enumerate(j['phase']):
 d=j['timing']['stanceFraction']; new=p/d*.68 if p<d else .68+(p-d)/(1-d)*.32
 x=250-500*new/.68 if new<.68 else -250+500*(-2*((new-.68)/.32)**3+3*((new-.68)/.32)**2)
 v=[sum(L*fn(-math.radians(j['anglesDeg'][key][i])) for L,key in zip(lengths,keys)) for fn in [math.cos,math.sin]]
 lift=max(0,j['pointsLocomotionRemovedMetres']['toe'][i][1])*1750
 root.append((x-v[0],579-lift-v[1]))
print('lengths',lengths)
print('root with footCenter0: avg',*[sum(p[a] for p in root)/len(root) for a in [0,1]],'range',[(min(p[a] for p in root),max(p[a] for p in root)) for a in [0,1]])
for i in range(0,201,20):print(j['phase'][i],root[i])
