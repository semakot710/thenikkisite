import json,math
from pathlib import Path
r=Path(__file__).parent;d=json.loads((r/'hind-tracks.json').read_text())
for frame in range(350,471,10):
 p=d['tracks'][frame-d['start']]
 angles=[round(math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])),1) for a,b in zip(p[1:],p[2:])]
 print(frame,'hip/knee/hock/MTP',[[round(x,1),round(y,1)] for x,y in p[1:]],'angles',angles)
