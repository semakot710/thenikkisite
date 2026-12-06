import cv2, numpy as np, json
from pathlib import Path
cv2.setNumThreads(4)
out=Path(__file__).parent
cap=cv2.VideoCapture('/Users/makbookair/Downloads/ScreenRecording_11-27-2026 00-23-16_1.mov')
frames=[]
for i in range(81):
    ok,f=cap.read()
    if not ok: break
    frames.append(f)
names=['blade_top','blade','shoulder','rib','belly','pelvis','hip','tail_base','eye','muzzle','neck','stifle','hock','hind_wrist','elbow','fore_wrist','fore_toe','abdomen','tail_mid','tail_end']
points=np.float32([[426,317],[448,360],[428,423],[554,407],[556,508],[700,373],[667,423],[795,395],[205,387],[142,481],[318,374],[632,500],[655,607],[574,661],[471,586],[400,641],[407,667],[548,470],[875,452],[1003,531]])
tracks=[points.copy()];errors=[]
for a,b in zip(frames,frames[1:]):
    ag=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY);bg=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY)
    p1,status,error=cv2.calcOpticalFlowPyrLK(ag,bg,points[:,None],None,winSize=(35,35),maxLevel=4,criteria=(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,40,.001))
    back,_,_=cv2.calcOpticalFlowPyrLK(bg,ag,p1,None,winSize=(35,35),maxLevel=4)
    errors.append(np.linalg.norm(back[:,0]-points,axis=1).tolist())
    points=p1[:,0];tracks.append(points.copy())
tracks=np.array(tracks)
result={name:{'loop_error':float(np.linalg.norm(tracks[-1,j]-tracks[0,j])),'max_fb_error':float(np.max(np.array(errors)[:,j])),'points':tracks[:,j].round(2).tolist()} for j,name in enumerate(names)}
(out/'tracked.json').write_text(json.dumps(result,indent=2))
for j,name in enumerate(names): print(name,'loop',round(result[name]['loop_error'],2),'FB',round(result[name]['max_fb_error'],2),'range',np.ptp(tracks[:,j],axis=0).round(1))
for page in range(4):
    tiles=[]
    for i in range(page*20,page*20+20,4):
        f=frames[i].copy()
        for j,(x,y) in enumerate(tracks[i]):
            color=(0,40,255) if j<11 else (0,255,255)
            cv2.circle(f,(int(x),int(y)),4,color,-1)
            cv2.putText(f,str(j),(int(x)+4,int(y)-4),cv2.FONT_HERSHEY_SIMPLEX,.45,color,1)
        cv2.putText(f,'FRAME '+str(i),(20,40),cv2.FONT_HERSHEY_SIMPLEX,1,(0,0,255),2)
        tiles.append(cv2.resize(f,(888,546)))
    tiles.append(np.full_like(tiles[0],255))
    sheet=np.vstack([np.hstack(tiles[i:i+2]) for i in range(0,6,2)])
    cv2.imwrite(str(out/f'tracked-{page}.jpg'),sheet)
