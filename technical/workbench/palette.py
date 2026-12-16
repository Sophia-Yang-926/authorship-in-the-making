"""Offline graph builder from the studio workbench. No jobs are submitted."""
from generation_engine import ensure, input_name, generation_graph


def graph_for(r,uploaded,job_id):
    base={**r,'denoise':1.,'inputs':{'source':r['inputs']['source']}}
    g=generation_graph(base,{'source':uploaded['source']},job_id)
    ensure(set(uploaded)==set(r['inputs']) and '20' not in g and '13' not in g and '9' in g,'输入有误')
    def node(num,kind,**entries):
        key=str(num)
        ensure(key not in g,'重复节点')
        g[key]={'class_type':kind,'inputs':entries}
        return [key,0]
    def load(idx,name):
        return node(idx,'LoadImage',image=input_name(uploaded[name]))
    def composite(idx,to,src,m):
        return node(idx,'ImageCompositeMasked',destination=to,source=src,mask=m,x=0,y=0,resize_source=False)
    del g['4']
    s=r['settings'];c=r['localColor']
    parent=load(30,'parent')
    # A restore is an exact composite from the verified grandparent. The restored pixels
    # must not pass through the decoder and must be excluded from the diffusion mask.
    base_image=parent
    if 'RESTORE' in c['swatches']:
        i=c['swatches'].index('RESTORE')
        k=40+5*i
        revert=node(k+1,'ImageToMask',image=load(k,'mask'+str(i)),channel='red')
        base_image=composite(35,parent,load(34,'restore'),revert)
    init=base_image
    total=None
    for i,color in enumerate(c['swatches']):
        if color=='RESTORE':continue
        k=40+5*i
        mask=node(k+1,'ImageToMask',image=load(k,'mask'+str(i)),channel='red')
        total=mask if total is None else node(k+2,'MaskComposite',destination=total,source=mask,x=0,y=0,operation='add')
        if c['anchor']:
            pigment=node(k+3,'EmptyImage',width=s['width'],height=s['height'],batch_size=1,color=int(color[1:],16))
            init=composite(k+4,init,pigment,mask)
    enc=node(31,'VAEEncode',pixels=init,vae=['1',2])
    latent=node(32,'SetLatentNoiseMask',samples=enc,mask=total)
    g['14']['inputs'].update(denoise=r['denoise'],latent_image=latent)
    active=total
    if c.get('edge')=='inside/2px':
        # Only soften the inside of the final placement. The denoiser sees the same hard mask.
        raster=node(80,'MaskToImage',mask=total)
        blur=node(81,'ImageBlur',image=raster,blur_radius=2,sigma=1.)
        weight=node(82,'ImageToMask',image=blur,channel='red')
        active=node(83,'MaskComposite',destination=total,source=weight,x=0,y=0,operation='multiply')
    g['16']['inputs']['images']=composite(33,base_image,['15',0],active)
    return g
