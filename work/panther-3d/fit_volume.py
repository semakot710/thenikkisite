"""Reference-guided rest-volume sculpting. Fits a volumetric mesh's projected
silhouette once at authoring time, never warps rendered frames or stretches bones.
The depth coordinates remain volumetric. Input image pixels are not modified."""
import numpy as np
import cv2

def profile(mask):
 contour=max(cv2.findContours(mask.astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea)[:,0,:].astype(float)
 start=np.argmin(np.linalg.norm(contour-[75,350],axis=1));contour=np.roll(contour,-start,axis=0);contour=np.vstack([contour,contour[0]])
 arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(contour,axis=0),axis=1))];arc/=arc[-1]
 return np.column_stack([np.interp(np.linspace(0,1,601),arc,contour[:,k]) for k in range(2)])
def fit_volume(primitives,positions,joints,read,append,opaque):
 h,w=opaque.shape
 mask=np.zeros((h,w),np.uint8)
 for pr,p in zip(primitives,positions):
  if pr.get('material')==2:continue
  uv=np.column_stack([900-p[:,2]*800,800-p[:,1]*800]);idx=read(pr['indices']).astype(int).reshape(-1,3)
  for triangle in np.round(uv[idx]).astype(np.int32):cv2.fillConvexPoly(mask,triangle,1)
 s=profile(mask);t=profile(opaque)
 n=len(s);d=np.sum((s[:,None,:]-t[None,:,:])**2,axis=2);cost=np.full((n+1,n+1),np.inf);cost[0,0]=0;trace=np.zeros((n,n),np.uint8)
 for i in range(n):
  for k in range(max(0,i-100),min(n,i+101)):
   candidates=[cost[i,k],cost[i,k+1]+6,cost[i+1,k]+6];which=np.argmin(candidates);cost[i+1,k+1]=d[i,k]+candidates[which];trace[i,k]=which
 matched=[[] for _ in range(n)];i=k=n-1
 while i>=0 and k>=0:
  matched[i].append(t[k]);a=trace[i,k]
  if a==0:i-=1;k-=1
  elif a==1:i-=1
  else:k-=1
 ids=np.arange(0,n-1,5);a=s[ids]/800;b=np.array([np.mean(matched[i],axis=0) if matched[i] else s[i] for i in ids])/800
 # Thin-plate spline field in the side plane, regularized to avoid hard cuts.
 def kernel(r):return r*r*np.log(np.maximum(r,1e-9))
 K=kernel(np.linalg.norm(a[:,None,:]-a[None,:,:],axis=2));P=np.c_[np.ones(len(a)),a]
 A=np.block([[K+np.eye(len(a))*.000002,P],[P.T,np.zeros((3,3))]])
 coef=np.linalg.solve(A,np.vstack([b-a,np.zeros((3,2))]))
 def deform(p):
  out=p.copy();v=np.column_stack([900-p[:,2]*800,800-p[:,1]*800])/800
  v+=kernel(np.linalg.norm(v[:,None,:]-a[None,:,:],axis=2))@coef[:len(a)]+np.c_[np.ones(len(v)),v]@coef[len(a):]
  out[:,1]=1-v[:,1];out[:,2]=1.125-v[:,0];return out
 fitted=[deform(p) for p in positions]
 after=np.zeros_like(mask)
 for pr,p in zip(primitives,fitted):
  if pr.get('material')==2:continue
  uv=np.column_stack([900-p[:,2]*800,800-p[:,1]*800]);idx=read(pr['indices']).astype(int).reshape(-1,3)
  for triangle in np.round(uv[idx]).astype(np.int32):cv2.fillConvexPoly(after,triangle,1)
 iou=lambda a,b:np.sum((a>0)&(b>0))/np.sum((a>0)|(b>0))
 print('Reference silhouette IoU:',round(iou(mask,opaque),3),'→',round(iou(after,opaque),3))
 return fitted,deform(joints)
