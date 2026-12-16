"""Offline graph builder from the studio workbench. No jobs are submitted."""
from generation_engine import ensure, input_name, generation_graph


def graph_for(r,uploaded,job_id):
    ensure(set(uploaded)==set(r['inputs'])=={'source','guide','parent','mask0'},'输入图不符')
    base={**r,'denoise':1.,'inputs':{k:r['inputs'][k] for k in ('source','guide')}}
    base.pop('localStructure')
    graph=generation_graph(base,{k:uploaded[k] for k in base['inputs']},job_id)
    ensure('20' not in graph and graph['14']['inputs']['positive']==['13',0] and graph['14']['inputs']['model']==['9',0],'参考与布局不能断开')
    def node(i,kind,**inputs):
        key=str(i)
        ensure(key not in graph,'节点重复')
        graph[key]={'class_type':kind,'inputs':inputs}
        return [key,0]
    del graph['4']
    parent=node(30,'LoadImage',image=input_name(uploaded['parent']))
    mask=node(41,'ImageToMask',image=node(40,'LoadImage',image=input_name(uploaded['mask0'])),channel='red')
    latent=node(31,'VAEEncode',pixels=parent,vae=['1',2])
    restricted=node(32,'SetLatentNoiseMask',samples=latent,mask=mask)
    graph['14']['inputs'].update(denoise=r['denoise'],latent_image=restricted)
    # Multiplication by the ORIGINAL mask makes the soft transition entirely internal.
    mask_img=node(80,'MaskToImage',mask=mask)
    blur=node(81,'ImageBlur',image=mask_img,blur_radius=2,sigma=1.)
    softened=node(82,'ImageToMask',image=blur,channel='red')
    inside=node(83,'MaskComposite',destination=mask,source=softened,x=0,y=0,operation='multiply')
    final=node(33,'ImageCompositeMasked',destination=parent,source=['15',0],mask=inside,x=0,y=0,resize_source=False)
    graph['16']['inputs']['images']=final
    return graph
