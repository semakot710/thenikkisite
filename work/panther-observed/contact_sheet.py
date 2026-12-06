import cv2,numpy as np
from PIL import Image,ImageDraw
from pathlib import Path
out=Path(__file__).parent
cap=cv2.VideoCapture('/Users/makbookair/Documents/Codex/2026-09-27/v/work/panther-gait/reference.mp4')
print('frames',cap.get(cv2.CAP_PROP_FRAME_COUNT),'fps',cap.get(cv2.CAP_PROP_FPS))
sheet=Image.new('RGB',(1350,936),'white');d=ImageDraw.Draw(sheet)
for i,n in enumerate(range(295,416,10)):
 if i>=12:break
 cap.set(cv2.CAP_PROP_POS_FRAMES,n);ok,f=cap.read();assert ok
 cv2.imwrite(str(out/f'frame-{n}.png'),f)
 im=Image.fromarray(cv2.cvtColor(f[100:540],cv2.COLOR_BGR2RGB));im.thumbnail((450,220));x=(i%3)*450;y=(i//3)*234;sheet.paste(im,(x,y));d.text((x+8,y+220),f'Frame {n}',fill='black')
sheet.save(out/'motion-contact.jpg')
