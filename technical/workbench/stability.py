"""Original regional target comparison for a directory of binary controls."""
from measure import rgb, lab, masked, pct, med
import numpy as np


def measure_distance(parent,child,directory,c):
    orig=lab(parent); revision=lab(child)
    masks=[rgb(directory/f'control-{i}.png',h)[:,:,0] for i,h in enumerate(c['files'])]
    assert all(np.isin(m,[0,255]).all() for m in masks)
    reg=masked(parent,child,masks,c['swatches'])
    assert reg['protectedChanged']==reg['outsideMax']==0
    before=[];after=[];by=[]
    for m,code in zip(masks,c['swatches']):
        selected=m>0
        swatch=lab(np.array(list(bytes.fromhex(code[1:])),np.uint8))
        u=np.linalg.norm(orig[selected]-swatch,axis=1)
        v=np.linalg.norm(revision[selected]-swatch,axis=1)
        before.append(u);after.append(v)
        by.append(dict(hex=code,area=int(selected.sum()),before=med(u),after=med(v),closer=pct((v<u).sum(),len(u))))
    b=np.concatenate(before);a=np.concatenate(after)
    assert len(a)==reg['editable']
    return reg,dict(edited=len(a),outside=reg['protected'],outsideChanged=reg['protectedChanged'],maxOutside=reg['outsideMax'],
        before=med(b),after=med(a),closer=pct((a<b).sum(),len(a)),close12=pct((a<=12).sum(),len(a)),by=by,
        components=reg['totalComponents'],closerComponents=reg['closer'])


def rgb_diff(a,b):
    assert a.shape==b.shape
    d=np.abs(a.astype(np.int16)-b.astype(np.int16))
    return dict(mae=round(float(d.mean()),5),max=int(d.max()),equalRGB=bool(np.all(d==0)),differentPixels=int(np.any(d>0,axis=-1).sum()))
