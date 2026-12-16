"""Read-only connected regions in a parent image. Emit run lengths and measurements, never artwork."""
from pathlib import Path
from measure import np,lab,sha,write,rgb,read
from scipy.ndimage import gaussian_filter,label,find_objects,distance_transform_edt
import sys,hashlib,json
def catalog(img,edge_cut=1.8):
    h,w=img.shape[:2];total=w*h
    if total>786432:raise ValueError('只分析本机试稿')
    src=lab(img)
    sm=gaussian_filter(src,(.70,.70,0))
    diffs=[]
    for axis in (0,1):
        a=np.roll(sm,1,axis=axis)
        d=np.sqrt(np.sum((a-sm)**2,axis=-1))
        if axis==0:d[0,:]=0
        else:d[:,0]=0
        diffs.extend([d,np.roll(d,-1,axis=axis)])
    grad=np.max(diffs,axis=0)
    groups,n=label(grad<edge_cut)
    counts=np.bincount(groups.ravel())
    entries=[];candidates=np.zeros_like(groups)
    minimum=max(25,int(total*.00016))
    for idx,bbox in enumerate(find_objects(groups),1):
        if counts[idx]<minimum or counts[idx]>.055*total:continue
        core=groups[bbox]==idx
        values=src[bbox][core]
        typical=np.median(values,axis=0)
        if np.percentile(np.linalg.norm(values-typical,axis=-1),90)>10:continue
        candidates[bbox][core]=idx
        entries.append((idx,typical))
    d,inds=distance_transform_edt(candidates==0,return_indices=True)
    nearest=candidates[tuple(inds)]
    medians=np.zeros((n+1,3),np.float32)
    for idx,typical in entries:medians[idx]=typical
    # Restrict to measured pixels with comparable colour right against a connected interior.
    allowance=(d<=2.5)&(groups==0)&(np.linalg.norm(src-medians[nearest],axis=-1)<8.0)
    candidates[allowance]=nearest[allowance]
    results=[]
    for idx,typical in entries:
        mask=candidates==idx
        yy,xx=np.where(mask)
        if not len(yy):continue
        ids=np.flatnonzero(mask.ravel())
        stamp=mask[yy.min():yy.max()+1,xx.min():xx.max()+1]
        score=int(np.argmax(distance_transform_edt(np.pad(stamp,1))[1:-1,1:-1]))
        dy,dx=divmod(score,int(xx.max()-xx.min()+1))
        p=np.median(img[mask],axis=0)
        color='#'+''.join('%02X'%int(np.round(t)) for t in p)
        blocks=np.split(ids,np.flatnonzero(np.diff(ids)>1)+1)
        results.append(dict(area=int(mask.sum()),center=[int(xx.min())+dx,int(yy.min())+dy],bounds=[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())],
                      color=color,coverage=round(100*len(ids)/total,3),runs=[[int(s[0]),len(s)] for s in blocks]))
    results.sort(key=lambda x:(x['center'][1],x['center'][0]))
    for i,r in enumerate(results):r['id']=i+1
    return dict(version=1,edgeCut=edge_cut,width=w,height=h,patches=results)
def describe(source):
    d=catalog(rgb(source));d['source']=sha(source)
    return d
