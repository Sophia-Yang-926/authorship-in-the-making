"""Read-only image measurements. No reconstructions, new image files, or model calls."""
import os
for env in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','VECLIB_MAXIMUM_THREADS','MKL_NUM_THREADS'):
    os.environ[env]='1'
from pathlib import Path
import json,hashlib,math,sys
import numpy as np
from scipy.ndimage import gaussian_filter, sobel, distance_transform_edt, label
from PIL import Image
def read(p):return json.loads(p.read_text())
def write(p,x):
    temp=p.with_name(p.name+'.partial')
    temp.write_text(json.dumps(x,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
    temp.replace(p)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rgb(p,expected=None):
    if expected is not None and sha(p)!=expected:raise ValueError('Source changed: '+p.name)
    with Image.open(p) as im:return np.array(im.convert('RGB'))
def pct(n,d):return round(100*float(n)/float(d),4) if d else None
def med(values):return round(float(np.median(values)),3) if len(values) else None
def lab(rgb):
    rgb=rgb.astype(np.float32)/255.
    linear=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
    xyz=linear@np.array([[.4124564,.3575761,.1804375],[.2126729,.7151522,.0721750],[.0193339,.1191920,.9503041]],np.float32).T
    xyz/=np.array([.95047,1,1.08883],np.float32)
    f=np.where(xyz>216/24389,np.cbrt(xyz),(24389/27*xyz+16)/116)
    return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],axis=-1)
def descaled(a):
    h,w=a.shape[:2]; s=192/min(h,w)
    # Numeric array only. No user-facing raster is created.
    return np.asarray(Image.fromarray(a).resize((round(w*s),round(h*s)),Image.Resampling.BOX))
def grid(field,n=3):
    h,w=field.shape
    y,x=np.mgrid[:h,:w]
    indices=((y*n)//h)*n+(x*n)//w
    z=np.bincount(indices.ravel(),weights=field.ravel(),minlength=n*n)
    t=z.sum()
    return z/t if t else np.zeros(n*n)
def ring(lightness):
    # How much high-contrast edge is approximately tangent to circles around the image centre?
    h,w=lightness.shape;short=min(h,w)
    y,x=np.mgrid[:h,:w];y=(y+.5-h/2)/short;x=(x+.5-w/2)/short
    radius=np.hypot(x,y);sectors=(np.arctan2(y,x)*24/(2*np.pi)).astype(float)
    sectors=(np.floor(sectors).astype(int)+24)%24
    ysm=gaussian_filter(lightness,1.65,mode='reflect')
    dx=sobel(ysm,axis=1)/8;dy=sobel(ysm,axis=0)/8
    mag=np.hypot(dx,dy)
    cos=np.abs(x*dx+y*dy)/(radius*mag+1.e-8)
    # Pool the strongest tangential edges per sector, for one radius at a time.
    # Only an approximate fit. A non-circular centre may escape detection.
    threshold=max(.65,np.percentile(mag,80))
    ans=[]
    for r in np.arange(.12,.401,.02):
        band=(np.abs(radius-r)<.04)
        aligned=band&(cos>=np.cos(np.pi/6))&(mag>=threshold)
        N=np.bincount(sectors[band],minlength=24)
        hits=np.bincount(sectors[aligned],minlength=24)
        counts=int((hits/np.maximum(1,N)>=.10).sum())
        ans.append({'radius':round(float(r),2),'sectors':counts,'portion':pct(counts,24)})
    return {'peak':max(ans,key=lambda p:p['sectors']),'threshold':round(float(threshold),3),'all':ans}
def weight(a):
    s=lab(descaled(a))
    maps=[];central=[]
    for small,large in [(1,5),(3,13),(7,27)]:
        f=gaussian_filter(s,(small,small,0))-gaussian_filter(s,(large,large,0))
        mag=np.linalg.norm(f,axis=2)
        mag=np.clip(mag-.001,0,None)
        if mag.sum():mag/=mag.sum()
        maps.append(mag)
        central.append(round(float(grid(mag)[4]*100),3))
    field=np.mean(maps,0)
    g=grid(field)
    top=int(np.argmax(g))
    entropy=-(g[g>0]*np.log(g[g>0])).sum()
    return dict(centerByScale=central,centerPct=round(float(g[4]*100),3),
       gridPct=[round(float(v*100),3) for v in g],strongestCell=top if g.sum() else None,
       largestPct=round(float(g[top]*100),3),effectiveCells=round(math.exp(entropy),3) if g.sum() else 0,
       circle=ring(s[:,:,0]))
def hsv(a):
    # Same inclusive pair of HSV bands as the previous review. Float64 for exact bin edges.
    r,g,b=[a[:,:,i].astype(np.float64) for i in range(3)]
    hi=a.max(axis=2).astype(np.float64);d=hi-a.min(axis=2)
    dh=np.where(d>0,d,1)
    h=(360+60*np.where(hi==r,(g-b)/dh,np.where(hi==g,2+(b-r)/dh,4+(r-g)/dh)))%360
    return h,d/np.maximum(hi,1),hi/255
def bands(a):
    h,s,v=hsv(a)
    orange=[(h>=12)&(h<=43)&(v>=.50)&(s>=limit) for limit in [.35,.45,.55]]
    yellow=[(h>43)&(h<70)&(v>=.75)&(s<=.45)&(s>=limit) for limit in [.12,.18,.24]]
    return orange,yellow
def color(a):
    k=a.shape[0]*a.shape[1]
    def stats(maps):
        counts=[int(m.sum()) for m in maps]
        cc,n=label(maps[1],np.ones((3,3),bool))
        count=np.bincount(cc.ravel())[1:]
        return dict(counts=counts,areaPct=pct(counts[1],k),componentsOver8=int((count>8).sum()),largest=int(count.max()) if n else 0)
    if a.shape[0]*a.shape[1]>1500000:
        # The original full-resolution A/B counts have already been verified with the same bins.
        raise ValueError('Use an archived count for large source files.')
    orange,yellow=bands(a)
    return dict(orange=stats(orange),paleYellow=stats(yellow))
def distance(a,b):return np.linalg.norm(a-b,axis=-1)
def masked(parent,out,ms,colors):
    assert parent.shape==out.shape
    masks=np.stack(ms,axis=0)
    orig=lab(parent);current=lab(out)
    edited=masks.max(axis=0)>0
    assert np.max((masks>0).sum(axis=0))==1 and edited.any() and not edited.all()
    delta=np.abs(parent.astype(np.int16)-out.astype(np.int16))
    changed=delta.max(axis=-1)>0
    regions=[]
    for i,m in enumerate(ms):
        code=colors[i]
        if code=='RESTORE':continue
        swatch=lab(np.array(list(bytes.fromhex(code[1:])),np.uint8))
        ind=m>0
        solid=m>127
        before,after=orig[solid],current[solid]
        comp,num=label(solid,structure=np.ones((3,3),bool))
        ccs=[]
        for n in range(1,num+1):
            item=comp==n
            ys,xs=np.where(item)
            if not len(ys):continue
            # Each swatch is compared to UNTOUCHED neighbours in a 2 to 10 px band.
            sl=(slice(max(0,ys.min()-12),ys.max()+13),slice(max(0,xs.min()-12),xs.max()+13))
            dist=distance_transform_edt(~item[sl])
            adj=(dist>=2)&(dist<=10)&~edited[sl]
            if not adj.any():continue
            near=np.median(orig[sl][adj],axis=0)
            ca=med(distance(orig[item],near));cb=med(distance(current[item],near))
            da=med(distance(orig[item],swatch));db=med(distance(current[item],swatch))
            ccs.append(dict(area=int(item.sum()),position=[int(np.median(xs)),int(np.median(ys))],
                    contrastBefore=ca,contrastAfter=cb,closer=db<da,contrastIncreased=cb>ca,
                    distanceBefore=da,distanceAfter=db))
        regions.append(dict(color=code,area=int(ind.sum()),interior=int(solid.sum()),
                            pixelsChanged=int((ind&changed).sum()),components=ccs,
                            closer=sum(1 for c in ccs if c['closer']),largerContrast=sum(1 for c in ccs if c['contrastIncreased']),
                            dBefore=med(distance(before,swatch)),dAfter=med(distance(after,swatch))))
    return dict(editable=int(edited.sum()),protected=int((~edited).sum()),changed=int(changed.sum()),
                protectedChanged=int((changed&~edited).sum()),outsideMax=int(delta[~edited].max()),
                changedPct=pct(changed.sum(),changed.size),areas=regions,
                totalComponents=sum(len(z['components']) for z in regions),
                closer=sum(z['closer'] for z in regions),contrastGained=sum(z['largerContrast'] for z in regions))
def edges(a):
    y=(a[:,:,0]*.2126+a[:,:,1]*.7152+a[:,:,2]*.0722)/255
    e=np.hypot(sobel(y,axis=1,mode='nearest')/4,sobel(y,axis=0,mode='nearest')/4)>=.15
    e[:2,:]=False;e[-2:,:]=False;e[:,:2]=False;e[:,-2:]=False
    return e,distance_transform_edt(~e) if e.any() else np.full(y.shape,np.inf)
def alignment(a,guide):
    e,da=edges(a);g,db=edges(guide)
    results={}
    for t in [2,4,8]:
        p=float((db[e]<=t).mean()) if e.any() else 0
        r=float((da[g]<=t).mean()) if g.any() else 0
        results[str(t)]={'precision':round(p,5),'recall':round(r,5),'f1':round(2*p*r/(p+r),5) if r+p else 0.}
    return results
