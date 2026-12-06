import cv2,numpy as np,json
from PIL import Image,ImageDraw
from pathlib import Path
r=Path(__file__).parent;cap=cv2.VideoCapture('/Users/makbookair/Documents/Codex/2026-09-27/v/work/panther-gait/reference.mp4');frames=[]
for n in range(598):
 ok,f=cap.read()
 if not ok:break
 frames.append(f)
gray=[cv2.cvtColor(f,cv2.COLOR_BGR2GRAY) for f in frames]
def track(name,start,end,mid,points):
 p=np.float32(points).reshape(-1,1,2); tracks={mid:p[:,0].copy()}
 for direction in [-1,1]:
  prev=mid;p=np.float32(points).reshape(-1,1,2)
  for n in range(mid+direction,end+1 if direction==1 else start-1,direction):
   p,status,err=cv2.calcOpticalFlowPyrLK(gray[prev],gray[n],p,None,winSize=(25,25),maxLevel=3,criteria=(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,35,.001));tracks[n]=p[:,0].copy();prev=n
 result=[tracks[n].tolist() for n in range(start,end+1)]
 (r/f'{name}-tracks.json').write_text(json.dumps({'start':start,'end':end,'tracks':result}))
 sample=list(range(start,end+1,10));sheet=Image.new('RGB',(1350,234*((len(sample)+2)//3)),'white');d=ImageDraw.Draw(sheet)
 colors=['#ffce00','#ff55aa','#66ff66','#22aaff','#ffffff']
 for i,n in enumerate(sample):
  im=Image.fromarray(cv2.cvtColor(frames[n][100:540],cv2.COLOR_BGR2RGB));dr=ImageDraw.Draw(im)
  for j,(x,y) in enumerate(tracks[n]):
   dr.ellipse((x-5,y-105,x+5,y-95),outline=colors[j%5],width=2);dr.text((x+5,y-100),str(j),fill=colors[j%5])
  im=im.resize((450,220));x=i%3*450;y=i//3*234;sheet.paste(im,(x,y));d.text((x+5,y+220),str(n),fill='black')
 sheet.save(r/f'{name}-tracking.jpg')
track('fore',270,410,355,[[568,198],[534,299],[428,349],[399,453]])
track('hind',330,470,395,[[373,212],[426,207],[469,310],[445,458],[515,503]])
print('Tracked fore 270–410; hind 330–470')
