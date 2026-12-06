"""Author a volumetric sculpture rest mesh and bind skeleton from a licensed
feline topology. Reference dimensions are built into the mesh, never applied
as a nonuniform display transform. The old 2D skin is not used."""
from pathlib import Path
import json,struct,copy
import numpy as np
from PIL import Image
import cv2
cv2.setNumThreads(4)
src=Path('work/panther-replacement/black-leopard.glb').read_bytes();jl=struct.unpack_from('<I',src,12)[0];doc=json.loads(src[20:20+jl]);off=20+jl;bl=struct.unpack_from('<I',src,off)[0];blob=bytearray(src[off+8:off+8+bl]);nodes=doc['nodes'];parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
world=[]
for i,n in enumerate(nodes):world.append(np.array(n.get('translation',[0,0,0]),float)+(world[parents[i]] if i in parents and parents[i]<i else 0))
# All skin joints have translation-only bind transforms in the base topology.
old=np.array(world[:32]);new=old.copy()
placements={0:[0,0,0],1:[0,.565,-.40],2:[0,.559,-.07],3:[0,.54,.28],4:[0,.55,.45],5:[0,.585,.525],6:[0,.61,.60],7:[0,.56,.71],8:[0,.60,-.54],9:[0,.56,-.73],10:[0,.47,-.92],11:[0,.32,-1.07],12:[0,.20,-1.04],13:[0,.225,-.93],14:[.075,.69,.66],15:[-.075,.69,.66]}
for side,sgn in [(16,1),(24,-1)]:
 for k,p in enumerate([[.078,.455,.42],[.082,.315,.30],[.078,.075,.34],[.078,.018,.38]]):placements[side+k]=[p[0]*sgn,p[1],p[2]]
for side,sgn in [(20,1),(28,-1)]:
 for k,p in enumerate([[.075,.55,-.445],[.093,.337,-.30],[.085,.152,-.55],[.085,.018,-.51]]):placements[side+k]=[p[0]*sgn,p[1],p[2]]
landmarks=json.loads(Path('work/panther-3d/reference-landmarks.json').read_text())
for i,n in enumerate(nodes[:32]):
 u,v=landmarks[n['name']];depth=old[i,0]*1.1
 new[i]=[depth,(800-v)/800,(900-u)/800]

def rotation(a,b):
 a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=np.dot(a,b)
 if np.linalg.norm(v)<1e-8:return np.eye(3)
 k=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]])
 return np.eye(3)+k+k@k/(1+c)
transforms=[]
for i in range(32):
 children=nodes[i].get('children',[]);R=np.eye(3);S=np.eye(3)
 if i in [1,2,3,4,5,8,9,10,11,12,16,17,18,20,21,22,24,25,26,28,29,30] and children:
  child=children[0];a=old[child]-old[i];b=new[child]-new[i];R=rotation(a,b);unit=a/np.linalg.norm(a);S+=np.outer(unit,unit)*(np.linalg.norm(b)/np.linalg.norm(a)-1)
 if i==6:S*=1.00
 if i in [14,15]:S*=1.00
 if i==13:R=rotation(old[13]-old[12],new[13]-new[12])
 transforms.append(R@S)

def read(index):
 a=doc['accessors'][index];v=doc['bufferViews'][a['bufferView']];dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',np.dtype(dt).itemsize*n)
 result=np.ndarray((a['count'],n),dtype=dt,buffer=blob,offset=offset,strides=(stride,np.dtype(dt).itemsize)).copy()
 if a.get('normalized') and a['componentType']!=5126:result=result.astype(float)/np.iinfo(dt).max
 return result
def append(arr,typ,component=5126):
 while len(blob)%4:blob.append(0)
 arr=np.asarray(arr,dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[component]);offset=len(blob);blob.extend(arr.tobytes());vi=len(doc['bufferViews']);doc['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':arr.nbytes});ai=len(doc['accessors']);a={'bufferView':vi,'componentType':component,'count':len(arr),'type':typ}
 if typ=='VEC3':a.update(min=arr.min(axis=0).tolist(),max=arr.max(axis=0).tolist())
 doc['accessors'].append(a);return ai
reference=np.asarray(Image.open('public/panther/sculpture/poster.png').convert('RGBA'))
rh,rw=reference.shape[:2]
opaque=(reference[:,:,3]>200).astype('uint8')
_,labels=cv2.distanceTransformWithLabels(1-opaque,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
solid_y,solid_x=np.where(opaque>0)
original=[]
for primitive in doc['meshes'][0]['primitives']:
 at=primitive['attributes'];p=read(at['POSITION']);w=read(at['WEIGHTS_0']);j=read(at['JOINTS_0']).astype(int);original.append((p.copy(),w.copy(),j.copy()));out=np.zeros_like(p)
 for c in range(4):
  for k in range(32):
   m=j[:,c]==k
   if m.any():out[m]+=((p[m]-old[k])@transforms[k].T+new[k])*w[m,c,None]
 # Author the back and ribcage volume against the side-view landmarks.
 trunk=((j>=1)&(j<=5))*w
 trunk=trunk.sum(axis=1)
 u0=900-out[:,2]*800
 lift=np.interp(u0,[250,400,550,750,1000,1150,1300],[0,12,42,66,48,20,0])/800
 out[:,1]+=lift*np.minimum(1,trunk*1.7)
 # Recompute real surface normals on the rest volume.
 idx=read(primitive['indices']).ravel().astype(int).reshape(-1,3)
 tailweight=(((j>=8)&(j<=13))*w).sum(axis=1)
 primitive['indices']=append(idx.ravel()[:,None],'SCALAR',5125)
 norm=np.zeros_like(out);face=np.cross(out[idx[:,1]]-out[idx[:,0]],out[idx[:,2]]-out[idx[:,0]])
 for c in range(3):np.add.at(norm,idx[:,c],face)
 norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-10)
 at['POSITION']=append(out,'VEC3');at['NORMAL']=append(norm,'VEC3');at.pop('COLOR_0',None)
 u=np.clip(900-out[:,2]*800,0,rw-1);v=np.clip(800-out[:,1]*800,0,rh-1)
 outside=opaque[v.astype(int),u.astype(int)]==0
 closest=labels[v.astype(int),u.astype(int)]-1
 u[outside]=solid_x[closest[outside]];v[outside]=solid_y[closest[outside]]
 at['TEXCOORD_0']=append(np.column_stack([u/rw,v/rh]),'VEC2')
for i in range(32):nodes[i]['translation']=(new[i]-(new[parents[i]] if i in parents and parents[i]<32 else 0)).tolist();nodes[i].pop('rotation',None);nodes[i].pop('scale',None)
# A new tapered tail volume follows a continuous centreline. 24 short bones
# distribute curvature without stretching its cross-section or making kinks.
controls=np.array([[1110,380],[1270,335],[1465,385],[1605,458],[1688,555],[1700,645],[1670,676],[1626,663],[1617,634]],float)
def catmull(t):
 s=t*(len(controls)-1);i=min(len(controls)-2,int(s));f=s-i
 a=controls[max(i-1,0)];b=controls[i];c=controls[i+1];d=controls[min(i+2,len(controls)-1)]
 return .5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f*f*f)
points=np.array([catmull(t) for t in np.linspace(0,1,241)])
arcs=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))]);arcs/=arcs[-1]
def tailpoint(t):
 u=np.interp(t,arcs,points[:,0]);v=np.interp(t,arcs,points[:,1]);return np.array([0,(800-v)/800,(900-u)/800])
tailbind=np.array([tailpoint(t) for t in np.linspace(0,1,25)])
first=len(nodes)
for k,pos in enumerate(tailbind):
 parent=1 if k==0 else first+k-1
 nodes[parent].setdefault('children',[]).append(first+k)
 nodes.append({'name':f'Sculpture_Tail_{k:02}', 'translation':(pos-(new[1] if k==0 else tailbind[k-1])).tolist()})
 doc['skins'][0]['joints'].append(first+k)
# Retain the original connected tail topology, including its rump attachment.
# Rebuild its centreline and weights, instead of cutting a hole in the rump.
oldtail=np.vstack([old[8:14],old[13]+(old[13]-old[12])*.95])
oldarc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(oldtail,axis=0),axis=1))];oldarc/=oldarc[-1]
for pr,(p,w,j) in zip(doc['meshes'][0]['primitives'],original):
 at=pr['attributes'];out=read(at['POSITION']);neww=w.copy();newj=j.copy()
 tw=(((j>=8)&(j<=13))*w).sum(axis=1)
 for vertex in np.where(tw>.0001)[0]:
  point=p[vertex];best=None
  for k in range(6):
   direction=oldtail[k+1]-oldtail[k];f=np.clip(np.dot(point-oldtail[k],direction)/np.dot(direction,direction),0,1);center=oldtail[k]+direction*f;distance=np.linalg.norm(point-center)
   if best is None or distance<best[0]:best=(distance,k,f,center,direction/np.linalg.norm(direction))
  _,k,f,center,direction=best;t=oldarc[k]+(oldarc[k+1]-oldarc[k])*f
  normal=np.cross(direction,[1,0,0]);normal/=np.linalg.norm(normal)
  offset=point-center;radial=np.dot(offset,normal);tangent=tailpoint(min(1,t+.001))-tailpoint(max(0,t-.001));tangent/=np.linalg.norm(tangent);n=np.cross(tangent,[1,0,0]);n/=np.linalg.norm(n)
  pos=tailpoint(t)+np.array([offset[0],0,0])+n*radial
  # The volume at the attachment blends with the hip surface continuously.
  out[vertex]=out[vertex]*(1-tw[vertex])+pos*tw[vertex]
  k=min(23,int(t*24));f=t*24-k
  accum={}
  for joint,weight in zip(j[vertex],w[vertex]):
   if not 8<=joint<=13:accum[int(joint)]=accum.get(int(joint),0)+weight
  accum[32+k]=tw[vertex]*(1-f);accum[33+k]=tw[vertex]*f
  top=sorted(accum.items(),key=lambda kv:-kv[1])[:4];total=sum(v for _,v in top)
  newj[vertex]=0;neww[vertex]=0
  for h,(joint,weight) in enumerate(top):newj[vertex,h]=joint;neww[vertex,h]=weight/total
 at['POSITION']=append(out,'VEC3');at['JOINTS_0']=append(newj,'VEC4',5123);at['WEIGHTS_0']=append(neww,'VEC4')
new=np.concatenate([new,tailbind])
from fit_volume import fit_volume
primitives=doc['meshes'][0]['primitives']
fitted,new=fit_volume(primitives,[read(p['attributes']['POSITION']) for p in primitives],new,read,append,opaque)
for pr,pts in zip(primitives,fitted):
 at=pr['attributes'];idx=read(pr['indices']).astype(int).reshape(-1,3);normal=np.zeros_like(pts);face=np.cross(pts[idx[:,1]]-pts[idx[:,0]],pts[idx[:,2]]-pts[idx[:,0]])
 for c in range(3):np.add.at(normal,idx[:,c],face)
 normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-10)
 at['POSITION']=append(pts,'VEC3');at['NORMAL']=append(normal,'VEC3')
 u=np.clip(900-pts[:,2]*800,0,rw-1);v=np.clip(800-pts[:,1]*800,0,rh-1);outside=opaque[v.astype(int),u.astype(int)]==0;closest=labels[v.astype(int),u.astype(int)]-1
 u[outside]=solid_x[closest[outside]];v[outside]=solid_y[closest[outside]];at['TEXCOORD_0']=append(np.column_stack([u/rw,v/rh]),'VEC2')
for i in range(32):nodes[i]['translation']=(new[i]-(new[parents[i]] if i in parents and parents[i]<32 else 0)).tolist()
for i in range(25):nodes[first+i]['translation']=(new[32+i]-new[1 if i==0 else 31+i]).tolist()
# Shoulder blades glide independently of the upper arm. Top-of-thigh weights
# stay on the pelvis so a leg rotation cannot drag the rump below the tail.
scapula_indices={}
for upper,side in [(16,'L'),(24,'R')]:
 node_index=len(nodes);skin_index=len(new);scapula_indices[upper]=skin_index
 parent=parents[upper];nodes[parent]['children'].remove(upper);nodes[parent]['children'].append(node_index)
 nodes.append({'name':f'Scapula_{side}','translation':(new[upper]-new[parent]).tolist(),'children':[upper]});nodes[upper]['translation']=[0,0,0]
 doc['skins'][0]['joints'].append(node_index);new=np.vstack([new,new[upper]])
for pr,(source,_,_) in zip(primitives,original):
 at=pr['attributes'];w=read(at['WEIGHTS_0']);j=read(at['JOINTS_0']).astype(int)
 for vertex in range(len(source)):
  accum={}
  for joint,weight in zip(j[vertex],w[vertex]):
   if weight<=0:continue
   factor=0;replacement=joint
   if joint in [16,24]:
    factor=np.clip((source[vertex,1]-old[joint,1]+.05)/.12,0,1);replacement=scapula_indices[joint]
   if joint in [20,28]:
    factor=np.clip((source[vertex,1]-old[joint,1]+.10)/.16,0,1);replacement=1
   accum[int(joint)]=accum.get(int(joint),0)+weight*(1-factor)
   accum[int(replacement)]=accum.get(int(replacement),0)+weight*factor
  # The pads and toes are rigid; only the wrist/hock rotates above them.
  if source[vertex,1]<.045:
   legweights={base:sum(weight for joint,weight in accum.items() if base<=joint<=base+3) for base in [16,20,24,28]}
   base=max(legweights,key=legweights.get)
   if legweights[base]>.6:accum={base+3:1}
  top=sorted(accum.items(),key=lambda kv:-kv[1])[:4];total=sum(v for _,v in top);j[vertex]=0;w[vertex]=0
  for h,(joint,weight) in enumerate(top):j[vertex,h]=joint;w[vertex,h]=weight/total
 at['JOINTS_0']=append(j,'VEC4',5123);at['WEIGHTS_0']=append(w,'VEC4')
ib=np.array([np.eye(4) for _ in range(len(new))]);ib[:,:3,3]=-new
# glTF matrices are stored column-major.
doc['skins'][0]['inverseBindMatrices']=append(ib.transpose(0,2,1).reshape(len(new),16),'MAT4')
doc['animations']=[]
# Carved dark metal; the runtime adds subtle engraving in object coordinates.
while len(blob)%4:blob.append(0)
photo=Path('public/panther/sculpture/poster.png').read_bytes();view=len(doc['bufferViews']);doc['bufferViews'].append({'buffer':0,'byteOffset':len(blob),'byteLength':len(photo)});blob.extend(photo)
doc['images']=[{'bufferView':view,'mimeType':'image/png'}];doc['textures']=[{'source':0}]
for m in doc['materials']:
 m.clear();m.update(name='Black patinated sculpture',pbrMetallicRoughness={'baseColorFactor':[.55,.55,.55,1],'baseColorTexture':{'index':0},'metallicFactor':.42,'roughnessFactor':.72})
# Whiskers belong to a living leopard, not the selected metal sculpture.
doc['meshes'][0]['primitives']=[p for p in doc['meshes'][0]['primitives'] if p.get('material')!=2]
doc['asset']['extras'].update(title='THE NIKKI — sculpture study',modifications='Rest mesh and skeleton proportions reauthored; dark carved metal material; new animation authored separately.',reference='User-selected Art Deco panther sculpture; closed-mouth dark-metal variation.')
doc['buffers']=[{'byteLength':len(blob)}]
while len(blob)%4:blob.append(0)
j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
out=struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob
Path('public/panther/sculpture-3d/model.glb').write_bytes(out)
Path('work/panther-3d/bind-joints.json').write_text(json.dumps({nodes[i]['name']:new[i].tolist() for i in range(32)},indent=2))
print('Wrote sculpture volume:',len(out),'bytes; 32 joints')
